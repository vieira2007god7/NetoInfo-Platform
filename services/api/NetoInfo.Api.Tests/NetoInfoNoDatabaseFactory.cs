using System.Collections.Generic;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

namespace NetoInfo.Api.Tests;

public sealed class NetoInfoNoDatabaseFactory : WebApplicationFactory<Program>
{
    private const string IsolatedConnection =
        "Host=127.0.0.1;Port=1;Database=netoinfo_no_database;Username=no_database;Password=unavailable;Timeout=1;Command Timeout=1";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:NetoInfo", IsolatedConnection);

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.Sources.Clear();
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:NetoInfo"] = IsolatedConnection
            });
        });
    }
}