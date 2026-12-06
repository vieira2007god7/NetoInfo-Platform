using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace NetoInfo.Api.Tests;

public class ApiHttpIntegrationTests : IClassFixture<NetoInfoNoDatabaseFactory>
{
    private readonly NetoInfoNoDatabaseFactory _factory;

    public ApiHttpIntegrationTests(NetoInfoNoDatabaseFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task HealthEndpoint_ShouldReturnOk()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var resp = await client.GetAsync("/health");
        Assert.Equal(System.Net.HttpStatusCode.OK, resp.StatusCode);
    }
}
