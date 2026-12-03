using System.Net;
using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace NetoInfo.Api.Tests;

public class ApiEndpointContractsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public ApiEndpointContractsTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    [Theory]
    [InlineData("/health")]
    [InlineData("/api/v1/info")]
    public async Task PublicEndpoints_ShouldSucceed(string path)
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync(path);
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
    }

    [Theory]
    [InlineData("/api/v1/clients")]
    [InlineData("/api/v1/equipment")]
    [InlineData("/api/v1/work-orders")]
    public async Task ProtectedDomainRoutes_WithoutAuth_ShouldReject(string path)
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync(path);
        Assert.True(
            resp.StatusCode == HttpStatusCode.Unauthorized ||
            resp.StatusCode == HttpStatusCode.Forbidden ||
            resp.StatusCode == HttpStatusCode.Redirect,
            $"Esperado 401/403/302 sem autenticacao em {path}, recebido {(int)resp.StatusCode} ({resp.StatusCode}).");
    }
}
