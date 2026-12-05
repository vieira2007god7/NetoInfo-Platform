using System;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace NetoInfo.Api.Tests;

public class InventoryEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public InventoryEndpointsTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task PostInventory_WithoutAuthOrAntiforgery_ShouldReject()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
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
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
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
}
