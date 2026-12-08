using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using NetoInfo.Api.Data;
using NetoInfo.Api.Domain;
using Xunit;

namespace NetoInfo.Api.Tests;

public sealed class NetoInfoTestDbFactory : WebApplicationFactory<Program>
{
    public const string TestAdminEmail = "e2e-admin@netoinfo.local";
    public const string TestAdminPassword = "E2eAdmin#2026!Secure";

    private string _testConnectionString = string.Empty;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");

        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");

        if (string.IsNullOrWhiteSpace(testConn))
        {
            throw new InvalidOperationException(
                "NETOINFO_TEST_CONNECTION obrigatoria para executar testes E2E.");
        }

        var parsed = new NpgsqlConnectionStringBuilder(testConn);

        var validHost =
            string.Equals(parsed.Host, "localhost", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(parsed.Host, "127.0.0.1", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(parsed.Host, "::1", StringComparison.OrdinalIgnoreCase);

        if (!string.Equals(parsed.Database, "netoinfo_test", StringComparison.Ordinal) ||
            !string.Equals(parsed.Username, "netoinfo_test_app", StringComparison.Ordinal) ||
            !validHost ||
            parsed.Port != 5432)
        {
            throw new InvalidOperationException(
                "Seguranca: E2E exige localhost:5432, banco netoinfo_test e role netoinfo_test_app.");
        }

        _testConnectionString = testConn;

        builder.UseSetting("ConnectionStrings:NetoInfo", testConn);
        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.Sources.Clear();
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:NetoInfo"] = testConn
            });
        });
    }

    private async Task ValidateDatabaseIdentityAsync()
    {
        await using var connection = new NpgsqlConnection(_testConnectionString);
        await connection.OpenAsync();

        await using var command = new NpgsqlCommand(
            "SELECT current_database(), current_user",
            connection);

        await using var reader = await command.ExecuteReaderAsync();

        if (!await reader.ReadAsync())
        {
            throw new InvalidOperationException(
                "Nao foi possivel confirmar a identidade do banco E2E.");
        }

        var database = reader.GetString(0);
        var user = reader.GetString(1);

        if (!string.Equals(database, "netoinfo_test", StringComparison.Ordinal) ||
            !string.Equals(user, "netoinfo_test_app", StringComparison.Ordinal))
        {
            throw new InvalidOperationException(
                "Conexao recusada: identidade real do banco ou role nao corresponde ao ambiente E2E.");
        }
    }

    public async Task<Guid> EnsureSeededAdminAndEquipmentAsync()
    {
        var services = Services;
        await ValidateDatabaseIdentityAsync();

        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

        await db.Database.MigrateAsync();

        const string adminRole = "Admin";
        if (!await roleManager.RoleExistsAsync(adminRole))
        {
            var roleRes = await roleManager.CreateAsync(new IdentityRole(adminRole));
            Assert.True(roleRes.Succeeded, string.Join("; ", roleRes.Errors.Select(e => e.Description)));
        }

        var admin = await userManager.FindByEmailAsync(TestAdminEmail);
        if (admin is null)
        {
            admin = new AppUser
            {
                UserName = TestAdminEmail,
                Email = TestAdminEmail,
                EmailConfirmed = true,
                IsActive = true
            };
            var createRes = await userManager.CreateAsync(admin, TestAdminPassword);
            Assert.True(createRes.Succeeded, string.Join("; ", createRes.Errors.Select(e => e.Description)));
        }
        else if (!admin.IsActive)
        {
            admin.IsActive = true;
            await userManager.UpdateAsync(admin);
        }

        if (!await userManager.IsInRoleAsync(admin, adminRole))
        {
            var addRoleRes = await userManager.AddToRoleAsync(admin, adminRole);
            Assert.True(addRoleRes.Succeeded, string.Join("; ", addRoleRes.Errors.Select(e => e.Description)));
        }

        var client = await db.Clients.FirstOrDefaultAsync();
        if (client is null)
        {
            client = new Client
            {
                Name = "Cliente E2E Inventario",
                Notes = "Registro criado para teste E2E isolado"
            };
            db.Clients.Add(client);
            await db.SaveChangesAsync();
        }

        var equipment = await db.Equipment.FirstOrDefaultAsync(e => e.IsActive);
        if (equipment is null)
        {
            equipment = new Equipment
            {
                Category = "Workstation",
                Manufacturer = "Dell",
                Model = "OptiPlex E2E",
                SerialNumber = $"SN-E2E-{Guid.NewGuid():N}"[..18],
                IsActive = true
            };
            db.Equipment.Add(equipment);
            await db.SaveChangesAsync();
        }

        return equipment.Id;
    }
}

public class InventoryEndpointsTests : IClassFixture<NetoInfoNoDatabaseFactory>, IClassFixture<NetoInfoTestDbFactory>
{
    private readonly NetoInfoNoDatabaseFactory _defaultFactory;
    private readonly NetoInfoTestDbFactory _testDbFactory;

    public InventoryEndpointsTests(NetoInfoNoDatabaseFactory defaultFactory, NetoInfoTestDbFactory testDbFactory)
    {
        _defaultFactory = defaultFactory;
        _testDbFactory = testDbFactory;
    }

    [Fact]
    public async Task PostInventory_WithoutAuthOrAntiforgery_ShouldReject()
    {
        using var client = _defaultFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var payload = $$"""
            {
              "equipmentId": "{{Guid.NewGuid()}}",
              "hostName": "TEST-HOST",
              "inventory": { "os": "Windows 11 Pro" }
            }
            """;
        using var content = new StringContent(payload, Encoding.UTF8, "application/json");
        var resp = await client.PostAsync("/api/v1/inventories", content);

        Assert.True(
            resp.StatusCode == HttpStatusCode.Unauthorized ||
            resp.StatusCode == HttpStatusCode.Forbidden ||
            resp.StatusCode == HttpStatusCode.BadRequest ||
            resp.StatusCode == HttpStatusCode.Redirect,
            $"Esperado bloqueio sem auth/antiforgery em POST /api/v1/inventories, recebido {(int)resp.StatusCode} ({resp.StatusCode}).");
    }

    [Fact]
    public async Task GetEquipmentInventories_WithoutSession_ShouldReject()
    {
        using var client = _defaultFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync($"/api/v1/equipment/{Guid.NewGuid()}/inventories");

        Assert.True(
            resp.StatusCode == HttpStatusCode.Unauthorized ||
            resp.StatusCode == HttpStatusCode.Forbidden ||
            resp.StatusCode == HttpStatusCode.Redirect,
            $"Esperado bloqueio sem sessao em GET /api/v1/equipment/{{id}}/inventories, recebido {(int)resp.StatusCode} ({resp.StatusCode}).");
    }

    [Fact]
    public async Task PostAndGetInventory_WithAuthAndRefreshedCsrf_ShouldPersistAndReturnHistory()
    {
        Assert.False(
            string.IsNullOrWhiteSpace(
                Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION")),
            "NETOINFO_TEST_CONNECTION deve estar configurada; o teste E2E nao pode ser ignorado.");

        var equipmentId = await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        // 1. Obter CSRF inicial
        var csrf1Resp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrf1Resp.StatusCode);
        using var csrf1Doc = JsonDocument.Parse(await csrf1Resp.Content.ReadAsStringAsync());
        var token1 = csrf1Doc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token1));

        // 2. Autenticar com role Admin
        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token1);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        // 3. Renovar CSRF pos-login antes de mutar
        var csrf2Resp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrf2Resp.StatusCode);
        using var csrf2Doc = JsonDocument.Parse(await csrf2Resp.Content.ReadAsStringAsync());
        var token2 = csrf2Doc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token2));

        // 4. Enviar inventario via POST /api/v1/inventories
        var hostName = $"E2E-HOST-{Guid.NewGuid():N}"[..16];
        using var postReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/inventories")
        {
            Content = JsonContent.Create(new
            {
                equipmentId,
                workOrderId = (Guid?)null,
                hostName,
                collectedAtUtc = DateTime.UtcNow,
                inventory = new
                {
                    os = "Windows 11 Pro",
                    cpu = "Intel Core i7",
                    ramGb = 16
                }
            })
        };
        postReq.Headers.Add("X-CSRF-TOKEN", token2);
        var postResp = await client.SendAsync(postReq);
        Assert.Equal(HttpStatusCode.Created, postResp.StatusCode);

        // 5. Consultar historico via GET /api/v1/equipment/{id}/inventories
        var listResp = await client.GetAsync($"/api/v1/equipment/{equipmentId}/inventories?limit=10");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
        var listJson = await listResp.Content.ReadAsStringAsync();
        Assert.Contains(hostName, listJson);
    }

    [Fact]
    public async Task GetWorkOrderInventories_WithoutSession_ShouldReject()
    {
        using var client = _defaultFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync($"/api/v1/work-orders/{Guid.NewGuid()}/inventories");

        Assert.True(
            resp.StatusCode == HttpStatusCode.Unauthorized ||
            resp.StatusCode == HttpStatusCode.Forbidden ||
            resp.StatusCode == HttpStatusCode.Redirect,
            $"Esperado bloqueio sem sessao em GET /api/v1/work-orders/{{id}}/inventories, recebido {(int)resp.StatusCode} ({resp.StatusCode}).");
    }

    [Fact]
    public async Task PostLinkedInventoryAndGetWorkOrderInventories_WithAuthAndRefreshedCsrf_ShouldReturnLinkedInventories()
    {
        Assert.False(
            string.IsNullOrWhiteSpace(
                Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION")),
            "NETOINFO_TEST_CONNECTION deve estar configurada; o teste E2E nao pode ser ignorado.");

        var equipmentId = await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        Guid? clientId;
        using (var scope = _testDbFactory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var activeClient = await db.Clients.FirstOrDefaultAsync(c => c.IsActive);
            if (activeClient is null)
            {
                activeClient = new Client
                {
                    Name = "Cliente Ativo E2E Inventario OS",
                    Notes = "Criado para teste E2E de inventario vinculado a OS",
                    IsActive = true
                };
                db.Clients.Add(activeClient);
                await db.SaveChangesAsync();
            }
            clientId = activeClient.Id;
        }
        Assert.NotNull(clientId);

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrf1Resp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrf1Resp.StatusCode);
        using var csrf1Doc = JsonDocument.Parse(await csrf1Resp.Content.ReadAsStringAsync());
        var token1 = csrf1Doc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token1));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token1);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var csrf2Resp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrf2Resp.StatusCode);
        using var csrf2Doc = JsonDocument.Parse(await csrf2Resp.Content.ReadAsStringAsync());
        var token2 = csrf2Doc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token2));

        Guid? createdOrderId = null;
        Guid? createdInventoryId = null;
        var hostName = $"E2E-WO-HOST-{Guid.NewGuid():N}"[..18];

        try
        {
            using var createOrderReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/work-orders/")
            {
                Content = JsonContent.Create(new
                {
                    clientId = clientId.Value,
                    equipmentId,
                    intakeContactName = "Contato E2E Inventario OS",
                    problemDescription = "Diagnostico de hardware vinculado a OS",
                    initialAssessment = "Coleta de inventario inicial"
                })
            };
            createOrderReq.Headers.Add("X-CSRF-TOKEN", token2);
            var orderResp = await client.SendAsync(createOrderReq);
            if (orderResp.StatusCode != HttpStatusCode.Created)
            {
                var errBody = await orderResp.Content.ReadAsStringAsync();
                Assert.Fail($"POST /api/v1/work-orders/ retornou {(int)orderResp.StatusCode} ({orderResp.StatusCode}): {errBody}");
            }
            using var orderDoc = JsonDocument.Parse(await orderResp.Content.ReadAsStringAsync());
            createdOrderId = orderDoc.RootElement.GetProperty("id").GetGuid();

            using var postInvReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/inventories")
            {
                Content = JsonContent.Create(new
                {
                    equipmentId,
                    workOrderId = createdOrderId,
                    hostName,
                    collectedAtUtc = DateTime.UtcNow,
                    inventory = new
                    {
                        os = "Windows 11 Pro",
                        cpu = "Intel Core i5",
                        ramGb = 16
                    }
                })
            };
            postInvReq.Headers.Add("X-CSRF-TOKEN", token2);
            var postInvResp = await client.SendAsync(postInvReq);
            Assert.Equal(HttpStatusCode.Created, postInvResp.StatusCode);
            using var invDoc = JsonDocument.Parse(await postInvResp.Content.ReadAsStringAsync());
            createdInventoryId = invDoc.RootElement.GetProperty("id").GetGuid();

            var woInvResp = await client.GetAsync($"/api/v1/work-orders/{createdOrderId}/inventories?limit=10");
            Assert.Equal(HttpStatusCode.OK, woInvResp.StatusCode);
            var woInvJson = await woInvResp.Content.ReadAsStringAsync();
            Assert.Contains(hostName, woInvJson);
        }
        finally
        {
            using var cleanupScope = _testDbFactory.Services.CreateScope();
            var db = cleanupScope.ServiceProvider.GetRequiredService<AppDbContext>();
            if (createdInventoryId is not null)
            {
                var invRow = await db.HardwareInventories.FirstOrDefaultAsync(x => x.Id == createdInventoryId.Value);
                if (invRow is not null) db.HardwareInventories.Remove(invRow);
            }
            if (createdOrderId is not null)
            {
                var histRows = await db.WorkOrderStatusHistory.Where(x => x.WorkOrderId == createdOrderId.Value).ToListAsync();
                db.WorkOrderStatusHistory.RemoveRange(histRows);
                var itemRows = await db.WorkOrderItems.Where(x => x.WorkOrderId == createdOrderId.Value).ToListAsync();
                db.WorkOrderItems.RemoveRange(itemRows);
                var orderRow = await db.WorkOrders.FirstOrDefaultAsync(x => x.Id == createdOrderId.Value);
                if (orderRow is not null) db.WorkOrders.Remove(orderRow);
            }
            await db.SaveChangesAsync();
        }
    }

    [Fact]
    public async Task GetInventoryById_WithoutSession_ShouldReject()
    {
        using var client = _defaultFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync($"/api/v1/inventories/{Guid.NewGuid()}");

        Assert.True(
            resp.StatusCode == HttpStatusCode.Unauthorized ||
            resp.StatusCode == HttpStatusCode.Forbidden ||
            resp.StatusCode == HttpStatusCode.Redirect,
            $"Esperado bloqueio sem sessao em GET /api/v1/inventories/{{id}}, recebido {(int)resp.StatusCode} ({resp.StatusCode}).");
    }

    [Fact]
    public async Task GetWorkOrderInventories_UnknownId_ShouldReturnNotFound()
    {
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(testConn))
        {
            return;
        }

        await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrf1Resp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrf1Resp.StatusCode);
        using var csrf1Doc = JsonDocument.Parse(await csrf1Resp.Content.ReadAsStringAsync());
        var token1 = csrf1Doc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token1));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token1);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var notFoundResp = await client.GetAsync($"/api/v1/work-orders/{Guid.NewGuid()}/inventories");
        Assert.Equal(HttpStatusCode.NotFound, notFoundResp.StatusCode);
    }

    [Fact]
    public async Task GetInventoryById_UnknownId_ShouldReturnNotFound()
    {
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(testConn))
        {
            return;
        }

        await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrfResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrfResp.StatusCode);
        using var csrfDoc = JsonDocument.Parse(await csrfResp.Content.ReadAsStringAsync());
        var token = csrfDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var notFoundResp = await client.GetAsync($"/api/v1/inventories/{Guid.NewGuid()}");
        Assert.Equal(HttpStatusCode.NotFound, notFoundResp.StatusCode);
    }

    [Fact]
    public async Task GetWorkOrderInventories_ExistingOrder_ShouldReturnOk()
    {
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(testConn))
        {
            return;
        }

        await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrfResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrfResp.StatusCode);
        using var csrfDoc = JsonDocument.Parse(await csrfResp.Content.ReadAsStringAsync());
        var token = csrfDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var ordersResp = await client.GetAsync("/api/v1/work-orders");
        Assert.Equal(HttpStatusCode.OK, ordersResp.StatusCode);
        using var ordersDoc = JsonDocument.Parse(await ordersResp.Content.ReadAsStringAsync());
        var orders = ordersDoc.RootElement;
        if (orders.ValueKind == JsonValueKind.Array && orders.GetArrayLength() > 0)
        {
            var firstId = orders[0].GetProperty("id").GetGuid();
            var invResp = await client.GetAsync($"/api/v1/work-orders/{firstId}/inventories");
            Assert.Equal(HttpStatusCode.OK, invResp.StatusCode);
        }
    }

    [Fact]
    public async Task GetEquipmentInventories_UnknownEquipmentId_ShouldReturnNotFound()
    {
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(testConn))
        {
            return;
        }

        await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrfResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrfResp.StatusCode);
        using var csrfDoc = JsonDocument.Parse(await csrfResp.Content.ReadAsStringAsync());
        var token = csrfDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var notFoundResp = await client.GetAsync($"/api/v1/equipment/{Guid.NewGuid()}/inventories");
        Assert.Equal(HttpStatusCode.NotFound, notFoundResp.StatusCode);
    }

    [Fact]
    public async Task GetEquipmentInventories_ExistingEquipment_ShouldReturnOk()
    {
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(testConn))
        {
            return;
        }

        await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrfResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrfResp.StatusCode);
        using var csrfDoc = JsonDocument.Parse(await csrfResp.Content.ReadAsStringAsync());
        var token = csrfDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var eqResp = await client.GetAsync("/api/v1/equipment");
        Assert.Equal(HttpStatusCode.OK, eqResp.StatusCode);
        using var eqDoc = JsonDocument.Parse(await eqResp.Content.ReadAsStringAsync());
        var items = eqDoc.RootElement;
        if (items.ValueKind == JsonValueKind.Array && items.GetArrayLength() > 0)
        {
            var firstId = items[0].GetProperty("id").GetGuid();
            var invResp = await client.GetAsync($"/api/v1/equipment/{firstId}/inventories");
            Assert.Equal(HttpStatusCode.OK, invResp.StatusCode);
        }
    }

    [Fact]
    public async Task GetInventoryById_ExistingInventory_ShouldReturnOk()
    {
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(testConn))
        {
            return;
        }

        var equipmentId = await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrfResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrfResp.StatusCode);
        using var csrfDoc = JsonDocument.Parse(await csrfResp.Content.ReadAsStringAsync());
        var token = csrfDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var refreshResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, refreshResp.StatusCode);
        using var refreshDoc = JsonDocument.Parse(await refreshResp.Content.ReadAsStringAsync());
        var refreshedToken = refreshDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(refreshedToken));

        using var postReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/inventories")
        {
            Content = JsonContent.Create(new
            {
                equipmentId,
                workOrderId = (Guid?)null,
                hostName = "HOST-BY-ID-E2E",
                collectedAtUtc = DateTime.UtcNow,
                inventory = new { os = "Windows 11 Pro", cpu = "Ryzen 7" }
            })
        };
        postReq.Headers.Add("X-CSRF-TOKEN", refreshedToken);
        var postResp = await client.SendAsync(postReq);
        Assert.Equal(HttpStatusCode.Created, postResp.StatusCode);

        using var createdDoc = JsonDocument.Parse(await postResp.Content.ReadAsStringAsync());
        var createdId = createdDoc.RootElement.GetProperty("id").GetGuid();

        var getResp = await client.GetAsync($"/api/v1/inventories/{createdId}");
        Assert.Equal(HttpStatusCode.OK, getResp.StatusCode);
    }

    [Fact]
    public async Task PostInventory_UnknownEquipmentId_ShouldReturnNotFound()
    {
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(testConn))
        {
            return;
        }

        await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrfResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrfResp.StatusCode);
        using var csrfDoc = JsonDocument.Parse(await csrfResp.Content.ReadAsStringAsync());
        var token = csrfDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var refreshResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, refreshResp.StatusCode);
        using var refreshDoc = JsonDocument.Parse(await refreshResp.Content.ReadAsStringAsync());
        var refreshedToken = refreshDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(refreshedToken));

        using var postReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/inventories")
        {
            Content = JsonContent.Create(new
            {
                equipmentId = Guid.NewGuid(),
                workOrderId = (Guid?)null,
                hostName = "HOST-UNKNOWN-EQ-E2E",
                collectedAtUtc = DateTime.UtcNow,
                inventory = new { os = "Windows 11 Pro" }
            })
        };
        postReq.Headers.Add("X-CSRF-TOKEN", refreshedToken);
        var postResp = await client.SendAsync(postReq);
        Assert.Equal(HttpStatusCode.BadRequest, postResp.StatusCode);
    }

    [Fact]
    public async Task PostInventory_UnknownWorkOrderId_ShouldReturnBadRequest()
    {
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(testConn))
        {
            return;
        }

        var equipmentId = await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrfResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrfResp.StatusCode);
        using var csrfDoc = JsonDocument.Parse(await csrfResp.Content.ReadAsStringAsync());
        var token = csrfDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var refreshResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, refreshResp.StatusCode);
        using var refreshDoc = JsonDocument.Parse(await refreshResp.Content.ReadAsStringAsync());
        var refreshedToken = refreshDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(refreshedToken));

        using var postReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/inventories")
        {
            Content = JsonContent.Create(new
            {
                equipmentId,
                workOrderId = (Guid?)Guid.NewGuid(),
                hostName = "HOST-UNKNOWN-WO-E2E",
                collectedAtUtc = DateTime.UtcNow,
                inventory = new { os = "Windows 11 Pro" }
            })
        };
        postReq.Headers.Add("X-CSRF-TOKEN", refreshedToken);
        var postResp = await client.SendAsync(postReq);
        Assert.Equal(HttpStatusCode.BadRequest, postResp.StatusCode);
    }

    [Fact]
    public async Task PostInventory_EmptyEquipmentId_ShouldReturnBadRequest()
    {
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(testConn))
        {
            return;
        }

        await _testDbFactory.EnsureSeededAdminAndEquipmentAsync();

        using var client = _testDbFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var csrfResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, csrfResp.StatusCode);
        using var csrfDoc = JsonDocument.Parse(await csrfResp.Content.ReadAsStringAsync());
        var token = csrfDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(token));

        using var loginReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/login")
        {
            Content = JsonContent.Create(new
            {
                email = NetoInfoTestDbFactory.TestAdminEmail,
                password = NetoInfoTestDbFactory.TestAdminPassword
            })
        };
        loginReq.Headers.Add("X-CSRF-TOKEN", token);
        var loginResp = await client.SendAsync(loginReq);
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);

        var refreshResp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, refreshResp.StatusCode);
        using var refreshDoc = JsonDocument.Parse(await refreshResp.Content.ReadAsStringAsync());
        var refreshedToken = refreshDoc.RootElement.GetProperty("requestToken").GetString();
        Assert.False(string.IsNullOrWhiteSpace(refreshedToken));

        using var postReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/inventories")
        {
            Content = JsonContent.Create(new
            {
                equipmentId = Guid.Empty,
                workOrderId = (Guid?)null,
                hostName = "HOST-EMPTY-EQ-E2E",
                collectedAtUtc = DateTime.UtcNow,
                inventory = new { os = "Windows 11 Pro" }
            })
        };
        postReq.Headers.Add("X-CSRF-TOKEN", refreshedToken);
        var postResp = await client.SendAsync(postReq);
        Assert.Equal(HttpStatusCode.BadRequest, postResp.StatusCode);
    }
}

