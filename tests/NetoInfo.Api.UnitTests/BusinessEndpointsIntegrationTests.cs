using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using NetoInfo.Api.Data;
using NetoInfo.Api.Domain;

namespace NetoInfo.Api.UnitTests;

public sealed class BusinessEndpointsIntegrationTests(NetoInfoRealAuthTestFactory factory)
    : IClassFixture<NetoInfoRealAuthTestFactory>
{
    private readonly NetoInfoRealAuthTestFactory _factory = factory;

    private HttpClient CreateCookieClient()
    {
        return _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
            HandleCookies = true
        });
    }

    private static async Task<string> FetchCsrfTokenAsync(HttpClient client)
    {
        var resp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        Assert.True(doc.RootElement.TryGetProperty("requestToken", out var tokenProp));
        var token = tokenProp.GetString();
        Assert.False(string.IsNullOrWhiteSpace(token));
        return token!;
    }

    private static async Task LoginAsync(HttpClient client, string email, string password)
    {
        var csrf = await FetchCsrfTokenAsync(client);
        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login");
        req.Headers.Add("X-CSRF-TOKEN", csrf);
        req.Content = JsonContent.Create(new { email, password });

        var resp = await client.SendAsync(req);
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
    }

    private static async Task<HttpResponseMessage> SendAuthedJsonAsync(
        HttpClient client, HttpMethod method, string url, object? payload = null)
    {
        var csrf = await FetchCsrfTokenAsync(client);
        using var req = new HttpRequestMessage(method, url);
        req.Headers.Add("X-CSRF-TOKEN", csrf);
        if (payload is not null)
        {
            req.Content = JsonContent.Create(payload);
        }
        return await client.SendAsync(req);
    }

    [Fact]
    public async Task Clients_Crud_DocumentNormalization_And_Conflict_WorkAgainstNetoInfoTest()
    {
        using var client = CreateCookieClient();
        await LoginAsync(client, _factory.AdminEmail, _factory.Password);

        var tag = Guid.NewGuid().ToString("N")[..8];
        var docRaw = $"12.345.678/{tag[..4]}-90";

        var createResp = await SendAuthedJsonAsync(client, HttpMethod.Post, "/api/v1/clients/", new
        {
            name = $"Cliente Integ {tag}",
            documentType = "CNPJ",
            documentNumber = docRaw,
            email = $"cliente-{tag}@netoinfo.local",
            phone = "19999990000",
            notes = "Criado em teste de integracao"
        });
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);

        var created = await createResp.Content.ReadFromJsonAsync<JsonElement>();
        var clientId = created.GetProperty("id").GetGuid();

        try
        {
            var dupResp = await SendAuthedJsonAsync(client, HttpMethod.Post, "/api/v1/clients/", new
            {
                name = $"Cliente Duplicado {tag}",
                documentNumber = $"12345678{tag[..4]}90"
            });
            Assert.Equal(HttpStatusCode.Conflict, dupResp.StatusCode);

            var putResp = await SendAuthedJsonAsync(client, HttpMethod.Put, $"/api/v1/clients/{clientId}", new
            {
                name = $"Cliente Atualizado {tag}",
                documentType = "CNPJ",
                documentNumber = docRaw,
                email = $"atualizado-{tag}@netoinfo.local",
                phone = "19988887777",
                notes = "Atualizado"
            });
            Assert.Equal(HttpStatusCode.OK, putResp.StatusCode);
            var updated = await putResp.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal($"Cliente Atualizado {tag}", updated.GetProperty("name").GetString());

            var delResp = await SendAuthedJsonAsync(client, HttpMethod.Delete, $"/api/v1/clients/{clientId}");
            Assert.Equal(HttpStatusCode.NoContent, delResp.StatusCode);

            var activeOnlyResp = await client.GetAsync("/api/v1/clients/");
            Assert.Equal(HttpStatusCode.OK, activeOnlyResp.StatusCode);
            var activeList = await activeOnlyResp.Content.ReadFromJsonAsync<JsonElement>();
            Assert.DoesNotContain(activeList.EnumerateArray(), x => x.GetProperty("id").GetGuid() == clientId);

            var withInactiveResp = await client.GetAsync("/api/v1/clients/?includeInactive=true");
            Assert.Equal(HttpStatusCode.OK, withInactiveResp.StatusCode);
            var allList = await withInactiveResp.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Contains(allList.EnumerateArray(), x => x.GetProperty("id").GetGuid() == clientId);
        }
        finally
        {
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var entity = await db.Clients.FirstOrDefaultAsync(x => x.Id == clientId);
            if (entity is not null)
            {
                db.Clients.Remove(entity);
                await db.SaveChangesAsync();
            }
        }
    }

    [Fact]
    public async Task Equipment_Crud_And_SoftDelete_WorkAgainstNetoInfoTest()
    {
        using var client = CreateCookieClient();
        await LoginAsync(client, _factory.AdminEmail, _factory.Password);

        var tag = Guid.NewGuid().ToString("N")[..8];
        var createResp = await SendAuthedJsonAsync(client, HttpMethod.Post, "/api/v1/equipment/", new
        {
            category = "Notebook",
            manufacturer = "Dell",
            model = $"Latitude-{tag}",
            serialNumber = $"SN-{tag}",
            assetTag = $"PAT-{tag}",
            description = "Equipamento teste",
            notes = "Bancada"
        });
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);

        var created = await createResp.Content.ReadFromJsonAsync<JsonElement>();
        var eqId = created.GetProperty("id").GetGuid();

        try
        {
            var putResp = await SendAuthedJsonAsync(client, HttpMethod.Put, $"/api/v1/equipment/{eqId}", new
            {
                category = "Notebook Corporativo",
                manufacturer = "Dell",
                model = $"Latitude-{tag}",
                serialNumber = $"SN-{tag}",
                assetTag = $"PAT-{tag}",
                description = "Equipamento atualizado",
                notes = "OK"
            });
            Assert.Equal(HttpStatusCode.OK, putResp.StatusCode);

            var delResp = await SendAuthedJsonAsync(client, HttpMethod.Delete, $"/api/v1/equipment/{eqId}");
            Assert.Equal(HttpStatusCode.NoContent, delResp.StatusCode);

            var activeResp = await client.GetAsync("/api/v1/equipment/");
            Assert.Equal(HttpStatusCode.OK, activeResp.StatusCode);
            var activeList = await activeResp.Content.ReadFromJsonAsync<JsonElement>();
            Assert.DoesNotContain(activeList.EnumerateArray(), x => x.GetProperty("id").GetGuid() == eqId);
        }
        finally
        {
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var entity = await db.Equipment.FirstOrDefaultAsync(x => x.Id == eqId);
            if (entity is not null)
            {
                db.Equipment.Remove(entity);
                await db.SaveChangesAsync();
            }
        }
    }

    [Fact]
    public async Task WorkOrders_Lifecycle_Items_VersionConflict_And_InvalidTransition_WorkAgainstNetoInfoTest()
    {
        using var client = CreateCookieClient();
        await LoginAsync(client, _factory.AdminEmail, _factory.Password);

        var tag = Guid.NewGuid().ToString("N")[..8];
        Guid clientId = Guid.Empty;
        Guid eqId = Guid.Empty;
        Guid woId = Guid.Empty;

        try
        {
            var cResp = await SendAuthedJsonAsync(client, HttpMethod.Post, "/api/v1/clients/", new
            {
                name = $"Cliente OS {tag}",
                phone = "19977776666",
                email = $"os-{tag}@netoinfo.local"
            });
            Assert.Equal(HttpStatusCode.Created, cResp.StatusCode);
            clientId = (await cResp.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

            var eResp = await SendAuthedJsonAsync(client, HttpMethod.Post, "/api/v1/equipment/", new
            {
                category = "Desktop",
                manufacturer = "Lenovo",
                model = $"ThinkCentre-{tag}",
                serialNumber = $"SER-{tag}"
            });
            Assert.Equal(HttpStatusCode.Created, eResp.StatusCode);
            eqId = (await eResp.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

            var woResp = await SendAuthedJsonAsync(client, HttpMethod.Post, "/api/v1/work-orders/", new
            {
                clientId,
                equipmentId = eqId,
                intakeContactName = "Responsavel Bancada",
                problemDescription = "Nao liga apos queda de energia",
                initialAssessment = "Fonte suspeita"
            });
            Assert.Equal(HttpStatusCode.Created, woResp.StatusCode);
            var woJson = await woResp.Content.ReadFromJsonAsync<JsonElement>();
            woId = woJson.GetProperty("id").GetGuid();
            var currentVersion = woJson.GetProperty("version").GetGuid();

            // Garantir GET de detalhe com itens e historico de status
            var initialGetResp = await client.GetAsync($"/api/v1/work-orders/{woId}");
            Assert.Equal(HttpStatusCode.OK, initialGetResp.StatusCode);

            var itemResp = await SendAuthedJsonAsync(client, HttpMethod.Post, $"/api/v1/work-orders/{woId}/items", new
            {
                itemType = (int)WorkOrderItemType.Service,
                description = "Diagnostico e troca de fonte",
                quantity = 1.5m,
                unitPrice = 100.00m,
                discount = 10.00m
            });
            Assert.Equal(HttpStatusCode.Created, itemResp.StatusCode);
            var itemJson = await itemResp.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal(140.00m, itemJson.GetProperty("total").GetDecimal());

            var getWoResp = await client.GetAsync($"/api/v1/work-orders/{woId}");
            Assert.Equal(HttpStatusCode.OK, getWoResp.StatusCode);
            currentVersion = (await getWoResp.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("version").GetGuid();

            var staleStatusResp = await SendAuthedJsonAsync(client, HttpMethod.Post, $"/api/v1/work-orders/{woId}/status", new
            {
                newStatus = (int)WorkOrderStatus.InProgress,
                reason = "Tentativa com versao antiga",
                expectedVersion = Guid.NewGuid()
            });
            Assert.Equal(HttpStatusCode.Conflict, staleStatusResp.StatusCode);

            var invalidTransResp = await SendAuthedJsonAsync(client, HttpMethod.Post, $"/api/v1/work-orders/{woId}/status", new
            {
                newStatus = (int)WorkOrderStatus.Completed,
                reason = "Pular etapas",
                expectedVersion = currentVersion
            });
            Assert.Equal(HttpStatusCode.Conflict, invalidTransResp.StatusCode);

            var toProgressResp = await SendAuthedJsonAsync(client, HttpMethod.Post, $"/api/v1/work-orders/{woId}/status", new
            {
                newStatus = (int)WorkOrderStatus.InProgress,
                reason = "Iniciando reparo",
                expectedVersion = currentVersion
            });
            Assert.Equal(HttpStatusCode.OK, toProgressResp.StatusCode);
            currentVersion = (await toProgressResp.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("version").GetGuid();

            var toCompletedResp = await SendAuthedJsonAsync(client, HttpMethod.Post, $"/api/v1/work-orders/{woId}/status", new
            {
                newStatus = (int)WorkOrderStatus.Completed,
                reason = "Reparo concluido com sucesso",
                expectedVersion = currentVersion
            });
            Assert.Equal(HttpStatusCode.OK, toCompletedResp.StatusCode);

            var blockedItemResp = await SendAuthedJsonAsync(client, HttpMethod.Post, $"/api/v1/work-orders/{woId}/items", new
            {
                itemType = (int)WorkOrderItemType.Part,
                description = "Peca pos-fechamento",
                quantity = 1m,
                unitPrice = 50m,
                discount = 0m
            });
            Assert.Equal(HttpStatusCode.Conflict, blockedItemResp.StatusCode);
        }
        finally
        {
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            if (woId != Guid.Empty)
            {
                var hist = await db.WorkOrderStatusHistory.Where(x => x.WorkOrderId == woId).ToListAsync();
                db.WorkOrderStatusHistory.RemoveRange(hist);
                var items = await db.WorkOrderItems.Where(x => x.WorkOrderId == woId).ToListAsync();
                db.WorkOrderItems.RemoveRange(items);
                var wo = await db.WorkOrders.FirstOrDefaultAsync(x => x.Id == woId);
                if (wo is not null) db.WorkOrders.Remove(wo);
            }
            if (eqId != Guid.Empty || clientId != Guid.Empty)
            {
                await db.SaveChangesAsync();
            }
            if (eqId != Guid.Empty)
            {
                var eq = await db.Equipment.FirstOrDefaultAsync(x => x.Id == eqId);
                if (eq is not null) db.Equipment.Remove(eq);
            }
            if (clientId != Guid.Empty)
            {
                var cl = await db.Clients.FirstOrDefaultAsync(x => x.Id == clientId);
                if (cl is not null) db.Clients.Remove(cl);
            }
            await db.SaveChangesAsync();
        }
    }
}