using System.Net;
using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace NetoInfo.Api.Tests;

public class SecurityEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public SecurityEndpointsTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task CsrfEndpoint_ShouldReturnOk()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync("/api/v1/security/csrf");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
    }

    [Fact]
    public async Task MeEndpoint_WithoutSession_ShouldReject()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync("/api/v1/security/me");
        Assert.True(
            resp.StatusCode == HttpStatusCode.Unauthorized ||
            resp.StatusCode == HttpStatusCode.Forbidden ||
            resp.StatusCode == HttpStatusCode.Redirect ||
            resp.StatusCode == HttpStatusCode.NoContent,
            $"Status inesperado em /api/v1/security/me sem sessao: {(int)resp.StatusCode} ({resp.StatusCode}).");
    }

    [Fact]
    public async Task PostProtectedRoute_WithoutAuthOrAntiforgery_ShouldReject()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        using var content = new StringContent("{}", System.Text.Encoding.UTF8, "application/json");
        var resp = await client.PostAsync("/api/v1/clients", content);
        Assert.True(
            resp.StatusCode == HttpStatusCode.Unauthorized ||
            resp.StatusCode == HttpStatusCode.Forbidden ||
            resp.StatusCode == HttpStatusCode.BadRequest ||
            resp.StatusCode == HttpStatusCode.Redirect,
            $"Esperado bloqueio sem auth/antiforgery em POST /api/v1/clients, recebido {(int)resp.StatusCode} ({resp.StatusCode}).");
    }
}
