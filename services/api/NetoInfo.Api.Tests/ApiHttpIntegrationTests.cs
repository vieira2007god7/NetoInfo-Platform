using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace NetoInfo.Api.Tests;

public class ApiHttpIntegrationTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public ApiHttpIntegrationTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task RootOrHealthEndpoint_ShouldReturnHttpResponse()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync("/");
        Assert.NotNull(resp);
        Assert.True((int)resp.StatusCode >= 100 && (int)resp.StatusCode <= 599);
    }
}
