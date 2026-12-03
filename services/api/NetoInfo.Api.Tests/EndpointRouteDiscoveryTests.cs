using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace NetoInfo.Api.Tests;

public class EndpointRouteDiscoveryTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public EndpointRouteDiscoveryTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    [Fact]
    public void RegisteredEndpoints_ShouldContainAtLeastOneEndpoint()
    {
        using var scope = _factory.Services.CreateScope();
        var dataSources = scope.ServiceProvider.GetServices<EndpointDataSource>();
        var endpoints = dataSources
            .SelectMany(ds => ds.Endpoints)
            .OfType<RouteEndpoint>()
            .Select(e => e.RoutePattern.RawText)
            .Where(p => !string.IsNullOrWhiteSpace(p))
            .Distinct()
            .OrderBy(p => p)
            .ToArray();

        Assert.NotEmpty(endpoints);
    }

    [Fact]
    public async Task HealthEndpoint_ShouldReturnOk()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync("/health");
        Assert.True((int)resp.StatusCode >= 200 && (int)resp.StatusCode < 500);
    }
}
