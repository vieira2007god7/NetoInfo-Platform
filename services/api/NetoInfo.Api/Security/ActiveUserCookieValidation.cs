using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;

namespace NetoInfo.Api.Security;

public static class ActiveUserCookieValidation
{
    public static void Configure(
        CookieAuthenticationOptions options,
        Func<ClaimsPrincipal, HttpContext, Task<bool>> isActive)
    {
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(isActive);

        var identityCookieValidation = options.Events.OnValidatePrincipal;

        options.Events.OnValidatePrincipal = async context =>
        {
            if (identityCookieValidation is not null)
                await identityCookieValidation(context);

            if (context.Principal?.Identity?.IsAuthenticated != true)
                return;

            var isUserActive = await isActive(
                context.Principal,
                context.HttpContext);

            if (!isUserActive)
            {
                context.RejectPrincipal();
                await context.HttpContext.SignOutAsync(
                    IdentityConstants.ApplicationScheme);
            }
        };
    }
}