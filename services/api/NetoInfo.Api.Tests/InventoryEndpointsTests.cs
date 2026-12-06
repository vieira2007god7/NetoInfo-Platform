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
using NetoInfo.Api.Data;
using NetoInfo.Api.Domain;
using Xunit;

namespace NetoInfo.Api.Tests;

public sealed class NetoInfoTestDbFactory : WebApplicationFactory<Program>
{
    public const string TestAdminEmail = "e2e-admin@netoinfo.local";
    public const string TestAdminPassword = "E2eAdmin#2026!Secure";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        var testConn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (!string.IsNullOrWhiteSpace(testConn))
        {
            if (!testConn.Contains("netoinfo_test", StringComparison.OrdinalIgnoreCase) ||
                testConn.Contains("Database=netoinfo;", StringComparison.OrdinalIgnoreCase))
            {
                throw new InvalidOperationException("Seguranca: NetoInfoTestDbFactory so pode usar o banco netoinfo_test.");
            }

            builder.UseSetting("ConnectionStrings:NetoInfo", testConn);
            builder.ConfigureAppConfiguration((_, config) =>
            {
                config.Sources.Clear();
                config.AddEnvironmentVariables();
                config.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["ConnectionStrings:NetoInfo"] = testConn
                });
            });
        }
    }

    public async Task<Guid> EnsureSeededAdminAndEquipmentAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

        var pending = await db.Database.GetPendingMigrationsAsync();
        if (pending.Any())
        {
            await db.Database.MigrateAsync();
        }
        else
        {
            await db.Database.EnsureCreatedAsync();
        }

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

public class InventoryEndpointsTests : IClassFixture<WebApplicationFactory<Program>>, IClassFixture<NetoInfoTestDbFactory>
{
    private readonly WebApplicationFactory<Program> _defaultFactory;
    private readonly NetoInfoTestDbFactory _testDbFactory;

    public InventoryEndpointsTests(WebApplicationFactory<Program> defaultFactory, NetoInfoTestDbFactory testDbFactory)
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
}

