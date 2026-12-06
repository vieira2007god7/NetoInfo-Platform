using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NetoInfo.Api.Data;
using NetoInfo.Api.Domain;

namespace NetoInfo.Api.UnitTests;

public sealed class NetoInfoRealAuthTestFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _testConnectionString;
    private readonly string? _previousEnvConn;
    private readonly string _adminEmail = $"admin-integ-{Guid.NewGuid():N}@netoinfo.local";
    private readonly string _techEmail = $"tech-integ-{Guid.NewGuid():N}@netoinfo.local";
    private readonly string _password = "Test#Pass!2026";
    private string? _adminUserId;
    private string? _techUserId;

    public NetoInfoRealAuthTestFactory()
    {
        var conn = Environment.GetEnvironmentVariable("NETOINFO_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(conn))
            throw new InvalidOperationException("NETOINFO_TEST_CONNECTION nao configurada para os testes reais em netoinfo_test.");

        if (!conn.Contains("netoinfo_test", StringComparison.OrdinalIgnoreCase) ||
            conn.Contains("Database=netoinfo;", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Seguranca: os testes de integracao so podem usar o banco netoinfo_test.");

        _testConnectionString = conn;
        _previousEnvConn = Environment.GetEnvironmentVariable("ConnectionStrings__NetoInfo");
        Environment.SetEnvironmentVariable("ConnectionStrings__NetoInfo", _testConnectionString);
    }

    public string AdminEmail => _adminEmail;
    public string TechEmail => _techEmail;
    public string Password => _password;
    public string AdminUserId => _adminUserId ?? throw new InvalidOperationException("Admin nao inicializado.");
    public string TechUserId => _techUserId ?? throw new InvalidOperationException("Tech nao inicializado.");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:NetoInfo", _testConnectionString);
        builder.ConfigureAppConfiguration((_, configBuilder) =>
        {
            configBuilder.Sources.Clear();
            configBuilder.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:NetoInfo"] = _testConnectionString
            });
        });
    }

    public async Task InitializeAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

        await db.Database.MigrateAsync();

        if (!await roleManager.RoleExistsAsync("Admin"))
            await roleManager.CreateAsync(new IdentityRole("Admin"));
        if (!await roleManager.RoleExistsAsync("Technician"))
            await roleManager.CreateAsync(new IdentityRole("Technician"));

        var admin = await userManager.FindByEmailAsync(_adminEmail);
        if (admin is null)
        {
            admin = new AppUser
            {
                UserName = _adminEmail,
                Email = _adminEmail,
                EmailConfirmed = true,
                IsActive = true
            };
            var created = await userManager.CreateAsync(admin, _password);
            Assert.True(created.Succeeded, string.Join("; ", created.Errors.Select(e => e.Description)));
            var addedRole = await userManager.AddToRoleAsync(admin, "Admin");
            Assert.True(addedRole.Succeeded, string.Join("; ", addedRole.Errors.Select(e => e.Description)));
        }
        _adminUserId = admin.Id;

        var tech = await userManager.FindByEmailAsync(_techEmail);
        if (tech is null)
        {
            tech = new AppUser
            {
                UserName = _techEmail,
                Email = _techEmail,
                EmailConfirmed = true,
                IsActive = true
            };
            var created = await userManager.CreateAsync(tech, _password);
            Assert.True(created.Succeeded, string.Join("; ", created.Errors.Select(e => e.Description)));
            var addedRole = await userManager.AddToRoleAsync(tech, "Technician");
            Assert.True(addedRole.Succeeded, string.Join("; ", addedRole.Errors.Select(e => e.Description)));
        }
        _techUserId = tech.Id;
    }

    public async Task SetUserActiveStateAsync(string userId, bool isActive)
    {
        using var scope = Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        var user = await userManager.FindByIdAsync(userId);
        Assert.NotNull(user);
        user!.IsActive = isActive;
        var res = await userManager.UpdateAsync(user);
        Assert.True(res.Succeeded, string.Join("; ", res.Errors.Select(e => e.Description)));
    }

    public async Task CleanupTestUsersAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();

        foreach (var email in new[] { _adminEmail, _techEmail })
        {
            var u = await userManager.FindByEmailAsync(email);
            if (u is not null)
            {
                await userManager.DeleteAsync(u);
            }
        }
        await db.SaveChangesAsync();
    }

    public new async Task DisposeAsync()
    {
        try
        {
            await CleanupTestUsersAsync();
        }
        finally
        {
            Environment.SetEnvironmentVariable("ConnectionStrings__NetoInfo", _previousEnvConn);
            await base.DisposeAsync();
        }
    }
}

[CollectionDefinition("NetoInfoRealAuth")]
public sealed class NetoInfoRealAuthCollection
    : ICollectionFixture<NetoInfoRealAuthTestFactory>
{
}

[Collection("NetoInfoRealAuth")]
public sealed class SecurityIntegrationTests(NetoInfoRealAuthTestFactory factory)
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

    [Fact]
    public async Task Login_Cookie_Me_Csrf_And_Logout_WorkAgainstNetoInfoTest()
    {
        using var client = CreateCookieClient();
        await LoginAsync(client, _factory.AdminEmail, _factory.Password);

        var meResp = await client.GetAsync("/api/v1/security/me");
        Assert.Equal(HttpStatusCode.OK, meResp.StatusCode);
        var meJson = await meResp.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(meJson.GetProperty("authenticated").GetBoolean());
        Assert.Equal(_factory.AdminEmail, meJson.GetProperty("email").GetString());

        using var missingCsrfReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/clients/");
        missingCsrfReq.Content = JsonContent.Create(new { name = "Cliente Sem CSRF" });
        var missingCsrfResp = await client.SendAsync(missingCsrfReq);
        Assert.Equal(HttpStatusCode.BadRequest, missingCsrfResp.StatusCode);

        var csrf = await FetchCsrfTokenAsync(client);
        using var validCsrfReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/clients/");
        validCsrfReq.Headers.Add("X-CSRF-TOKEN", csrf);
        validCsrfReq.Content = JsonContent.Create(new { name = "Cliente Teste Integracao" });
        var validCsrfResp = await client.SendAsync(validCsrfReq);
        Assert.Equal(HttpStatusCode.Created, validCsrfResp.StatusCode);

        var createdClient = await validCsrfResp.Content.ReadFromJsonAsync<JsonElement>();
        var clientId = createdClient.GetProperty("id").GetGuid();

        var delCsrf = await FetchCsrfTokenAsync(client);
        using var delReq = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/clients/{clientId}");
        delReq.Headers.Add("X-CSRF-TOKEN", delCsrf);
        var delResp = await client.SendAsync(delReq);
        Assert.Equal(HttpStatusCode.NoContent, delResp.StatusCode);

        var logoutCsrf = await FetchCsrfTokenAsync(client);
        using var logoutReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/security/logout");
        logoutReq.Headers.Add("X-CSRF-TOKEN", logoutCsrf);
        var logoutResp = await client.SendAsync(logoutReq);
        Assert.Equal(HttpStatusCode.NoContent, logoutResp.StatusCode);

        var afterLogoutMe = await client.GetAsync("/api/v1/security/me");
        Assert.True(afterLogoutMe.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Found or HttpStatusCode.Redirect);
    }

    [Fact]
    public async Task InactiveUser_IsRevokedOnSubsequentRequest_ViaActiveUserCookieValidation()
    {
        using var client = CreateCookieClient();
        await LoginAsync(client, _factory.TechEmail, _factory.Password);

        var beforeResp = await client.GetAsync("/api/v1/security/me");
        Assert.Equal(HttpStatusCode.OK, beforeResp.StatusCode);

        await _factory.SetUserActiveStateAsync(_factory.TechUserId, isActive: false);
        try
        {
            var afterResp = await client.GetAsync("/api/v1/security/me");
            Assert.True(afterResp.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Found or HttpStatusCode.Redirect);
        }
        finally
        {
            await _factory.SetUserActiveStateAsync(_factory.TechUserId, isActive: true);
        }
    }

    [Fact]
    public async Task AdminOnly_EnforcesRoleAuthorization_OnRealIdentitySession()
    {
        using var techClient = CreateCookieClient();
        await LoginAsync(techClient, _factory.TechEmail, _factory.Password);

        var forbiddenResp = await techClient.GetAsync("/api/v1/clients/");
        Assert.True(
            forbiddenResp.StatusCode is HttpStatusCode.Forbidden or HttpStatusCode.Found or HttpStatusCode.Redirect,
            $"Esperado Forbidden ou redirect para LoginPath em cookie auth, mas veio {forbiddenResp.StatusCode}.");

        using var adminClient = CreateCookieClient();
        await LoginAsync(adminClient, _factory.AdminEmail, _factory.Password);

        var allowedResp = await adminClient.GetAsync("/api/v1/clients/");
        Assert.Equal(HttpStatusCode.OK, allowedResp.StatusCode);
    }
}
