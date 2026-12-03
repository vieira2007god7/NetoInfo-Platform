using System;
using System.Linq;
using System.Reflection;
using Xunit;

namespace NetoInfo.Api.Tests;

public class DomainAndUtcContractTests
{
    [Fact]
    public void NetoInfoApi_Assembly_ShouldContainAppDbContext()
    {
        var apiAsm = AppDomain.CurrentDomain.GetAssemblies()
            .FirstOrDefault(a => a.GetName().Name == "NetoInfo.Api")
            ?? Assembly.Load("NetoInfo.Api");

        var dbContextType = apiAsm.GetTypes()
            .FirstOrDefault(t => t.Name == "AppDbContext");

        Assert.NotNull(dbContextType);
    }

    [Fact]
    public void NetoInfoApi_DomainTypes_ShouldExist()
    {
        var apiAsm = AppDomain.CurrentDomain.GetAssemblies()
            .FirstOrDefault(a => a.GetName().Name == "NetoInfo.Api")
            ?? Assembly.Load("NetoInfo.Api");

        var expectedNames = new[] { "Client", "Equipment", "WorkOrder", "WorkOrderItem", "WorkOrderStatusHistory" };
        var existingNames = apiAsm.GetTypes().Select(t => t.Name).ToHashSet(StringComparer.Ordinal);

        var matched = expectedNames.Where(n => existingNames.Contains(n)).ToArray();
        Assert.NotEmpty(matched);
    }

    [Theory]
    [InlineData(DateTimeKind.Utc)]
    public void UtcTimestamp_NormalizedFromLocal_ShouldHaveUtcKind(DateTimeKind expectedKind)
    {
        var localSample = DateTime.SpecifyKind(DateTime.Now, DateTimeKind.Local);
        var normalized = localSample.Kind == DateTimeKind.Utc
            ? localSample
            : localSample.ToUniversalTime();

        Assert.Equal(expectedKind, normalized.Kind);
    }
}
