using System.Net;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.DependencyInjection;

namespace NetoInfo.Api.UnitTests;

public class AdminAuthorizationTests : IClassFixture<NetoInfoApiFactory>
{
    private readonly HttpClient _client;
    private readonly NetoInfoApiFactory _factory;

    public AdminAuthorizationTests(NetoInfoApiFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Clients_WithoutAuthentication_Returns401()
    {
        var response = await _client.GetAsync("/api/v1/clients/");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Clients_AuthenticatedWithoutAdminRole_Returns403()
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/v1/clients/");
        request.Headers.Add("X-Test-User", "test-user");

        var response = await _client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task AdminOnlyPolicy_AuthorizesAdminRole()
    {
        var principal = new ClaimsPrincipal(
            new ClaimsIdentity(
                new[]
                {
                    new Claim(ClaimTypes.Name, "admin-test"),
                    new Claim(ClaimTypes.Role, "Admin")
                },
                "Test"));

        var authorization = _factory.Services
            .GetRequiredService<IAuthorizationService>();

        var result = await authorization.AuthorizeAsync(
            principal, null, "AdminOnly");

        Assert.True(result.Succeeded);
    }

    [Fact]
    public async Task AdminOnlyPolicy_RejectsOtherRoles()
    {
        var principal = new ClaimsPrincipal(
            new ClaimsIdentity(
                new[]
                {
                    new Claim(ClaimTypes.Name, "user-test"),
                    new Claim(ClaimTypes.Role, "Technician")
                },
                "Test"));

        var authorization = _factory.Services
            .GetRequiredService<IAuthorizationService>();

        var result = await authorization.AuthorizeAsync(
            principal, null, "AdminOnly");

        Assert.False(result.Succeeded);
    }
}