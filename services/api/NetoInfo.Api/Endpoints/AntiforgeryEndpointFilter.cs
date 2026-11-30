
using Microsoft.AspNetCore.Antiforgery;

namespace NetoInfo.Api.Endpoints;

public static class AntiforgeryEndpointFilter
{
    public static RouteGroupBuilder RequireAntiforgery(
        this RouteGroupBuilder group)
    {
        return group.AddEndpointFilter(async (context, next) =>
        {
            var method = context.HttpContext.Request.Method;

            if (!HttpMethods.IsPost(method) &&
                !HttpMethods.IsPut(method) &&
                !HttpMethods.IsPatch(method) &&
                !HttpMethods.IsDelete(method))
            {
                return await next(context);
            }

            var antiforgery = context.HttpContext.RequestServices
                .GetRequiredService<IAntiforgery>();

            try
            {
                await antiforgery.ValidateRequestAsync(context.HttpContext);
            }
            catch (AntiforgeryValidationException)
            {
                return Results.Problem(
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Token CSRF ausente ou invalido.");
            }

            return await next(context);
        });
    }
}
