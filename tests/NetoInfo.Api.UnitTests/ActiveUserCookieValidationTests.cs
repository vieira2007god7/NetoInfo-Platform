using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using NetoInfo.Api.Security;

namespace NetoInfo.Api.UnitTests;

public sealed class ActiveUserCookieValidationTests
{
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Configure_PreservesIdentityEvent_AndValidatesUserStatus(bool isActive)
    {
        var authentication = new RecordingAuthenticationService();
        using var services = new ServiceCollection()
            .AddSingleton<IAuthenticationService>(authentication)
            .BuildServiceProvider();

        var options = new CookieAuthenticationOptions();
        var originalEventCalled = false;
        options.Events.OnValidatePrincipal = _ =>
        {
            originalEventCalled = true;
            return Task.CompletedTask;
        };

        ActiveUserCookieValidation.Configure(options, (_, _) =>
        {
            Assert.True(originalEventCalled);
            return Task.FromResult(isActive);
        });

        var context = CreateContext(services);
        await options.Events.OnValidatePrincipal!(context);

        Assert.True(originalEventCalled);

        if (isActive)
        {
            Assert.NotNull(context.Principal);
            Assert.Null(authentication.SignedOutScheme);
        }
        else
        {
            Assert.Null(context.Principal);
            Assert.Equal(IdentityConstants.ApplicationScheme, authentication.SignedOutScheme);
        }
    }

    [Fact]
    public async Task Configure_DoesNotLookupUnauthenticatedPrincipal()
    {
        var authentication = new RecordingAuthenticationService();
        using var services = new ServiceCollection()
            .AddSingleton<IAuthenticationService>(authentication)
            .BuildServiceProvider();

        var options = new CookieAuthenticationOptions();
        var lookupCalled = false;
        ActiveUserCookieValidation.Configure(options, (_, _) =>
        {
            lookupCalled = true;
            return Task.FromResult(true);
        });

        var context = CreateContext(services, authenticated: false);
        await options.Events.OnValidatePrincipal!(context);

        Assert.False(lookupCalled);
        Assert.Null(authentication.SignedOutScheme);
    }

    private static CookieValidatePrincipalContext CreateContext(
        IServiceProvider services,
        bool authenticated = true)
    {
        var identity = new ClaimsIdentity(
            authenticated
                ? [new Claim(ClaimTypes.NameIdentifier, "test-user")]
                : [],
            authenticated ? IdentityConstants.ApplicationScheme : null);

        var principal = new ClaimsPrincipal(identity);
        var ticket = new AuthenticationTicket(
            principal,
            IdentityConstants.ApplicationScheme);
        var httpContext = new DefaultHttpContext
        {
            RequestServices = services
        };
        var scheme = new AuthenticationScheme(
            IdentityConstants.ApplicationScheme,
            IdentityConstants.ApplicationScheme,
            typeof(CookieAuthenticationHandler));

        return new CookieValidatePrincipalContext(
            httpContext,
            scheme,
            new CookieAuthenticationOptions(),
            ticket);
    }

    private sealed class RecordingAuthenticationService : IAuthenticationService
    {
        public string? SignedOutScheme { get; private set; }

        public Task<AuthenticateResult> AuthenticateAsync(
            HttpContext context, string? scheme) =>
            Task.FromResult(AuthenticateResult.NoResult());

        public Task ChallengeAsync(
            HttpContext context, string? scheme,
            AuthenticationProperties? properties) => Task.CompletedTask;

        public Task ForbidAsync(
            HttpContext context, string? scheme,
            AuthenticationProperties? properties) => Task.CompletedTask;

        public Task SignInAsync(
            HttpContext context, string? scheme, ClaimsPrincipal principal,
            AuthenticationProperties? properties) => Task.CompletedTask;

        public Task SignOutAsync(
            HttpContext context, string? scheme,
            AuthenticationProperties? properties)
        {
            SignedOutScheme = scheme;
            return Task.CompletedTask;
        }
    }
}