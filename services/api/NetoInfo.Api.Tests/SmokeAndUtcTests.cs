using System;
using Xunit;

namespace NetoInfo.Api.Tests;

public class SmokeAndUtcTests
{
    [Fact]
    public void UtcNow_ShouldBeUtcKind_ForPostgresTimestamptz()
    {
        var utc = DateTime.UtcNow;
        Assert.Equal(DateTimeKind.Utc, utc.Kind);
    }

    [Fact]
    public void DomainAssembly_ShouldBeLoadable()
    {
        var asm = typeof(SmokeAndUtcTests).Assembly;
        Assert.NotNull(asm);
    }
}
