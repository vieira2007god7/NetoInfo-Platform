using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using NetoInfo.Api.Data;
using NetoInfo.Api.Domain;
using NetoInfo.Api.Endpoints;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("NetoInfo")
    ?? throw new InvalidOperationException("ConnectionStrings:NetoInfo não configurada.");

builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));
builder.Services.AddIdentity<AppUser, IdentityRole>(options =>
{
    options.User.RequireUniqueEmail = true;
    options.Password.RequiredLength = 12;
    options.Password.RequireDigit = true;
    options.Password.RequireUppercase = true;
    options.Password.RequireLowercase = true;
    options.Password.RequireNonAlphanumeric = true;
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
})
.AddEntityFrameworkStores<AppDbContext>()
.AddDefaultTokenProviders();

var isDevelopment = builder.Environment.IsDevelopment();
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "NetoInfo.Auth";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = isDevelopment
        ? CookieSecurePolicy.SameAsRequest
        : CookieSecurePolicy.Always;
    options.SlidingExpiration = true;
    options.ExpireTimeSpan = TimeSpan.FromHours(8);
    options.LoginPath = "/api/v1/security/login";

    var identityCookieValidation = options.Events.OnValidatePrincipal;
    options.Events.OnValidatePrincipal = async context =>
    {
        if (identityCookieValidation is not null)
            await identityCookieValidation(context);

        if (context.Principal?.Identity?.IsAuthenticated != true)
            return;

        var userManager = context.HttpContext.RequestServices
            .GetRequiredService<UserManager<AppUser>>();

        var user = await userManager.GetUserAsync(context.Principal);

        if (user is null || !user.IsActive)
        {
            context.RejectPrincipal();
            await context.HttpContext.SignOutAsync(
                IdentityConstants.ApplicationScheme);
        }
    };
});
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";
    options.Cookie.Name = "NetoInfo.AntiForgery";
    options.Cookie.HttpOnly = false;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = isDevelopment
        ? CookieSecurePolicy.SameAsRequest
        : CookieSecurePolicy.Always;
});
builder.Services.AddAuthorization(options => {
    options.AddPolicy("AdminOnly", policy => policy.RequireRole("Admin"));
});
builder.Services.AddProblemDetails();

var app = builder.Build();
app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new { status = "healthy" })).AllowAnonymous();
app.MapGet("/api/v1/info", () => Results.Ok(new
{
    product = "NetoInfo Platform", version = "0.2.0", stage = "mvp-api"
})).AllowAnonymous();

app.MapApiEndpoints();

if (args.Contains("--provision-admin", StringComparer.Ordinal))
{
    using var scope = app.Services.CreateScope();
    var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
    var manager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

    var email = config["BootstrapAdmin:Email"]?.Trim();
    var password = config["BootstrapAdmin:Password"];

    if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        throw new InvalidOperationException(
            "Configure BootstrapAdmin:Email e BootstrapAdmin:Password via User Secrets antes do provisionamento.");

    await using var transaction = await db.Database.BeginTransactionAsync(
        System.Data.IsolationLevel.Serializable);

    if (await manager.Users.AnyAsync())
        throw new InvalidOperationException(
            "Já existe uma conta no sistema. Provisionamento inicial recusado.");

    const string adminRole = "Admin";
    if (!await roleManager.RoleExistsAsync(adminRole))
    {
        var roleResult = await roleManager.CreateAsync(new IdentityRole(adminRole));
        if (!roleResult.Succeeded)
            throw new InvalidOperationException(
                "Falha ao criar papel Admin: " +
                string.Join("; ", roleResult.Errors.Select(x => x.Description)));
    }

    var user = new AppUser
    {
        UserName = email,
        Email = email,
        EmailConfirmed = true,
        IsActive = true
    };

    var result = await manager.CreateAsync(user, password);
    if (!result.Succeeded)
        throw new InvalidOperationException(
            "Falha ao criar Administrador: " +
            string.Join("; ", result.Errors.Select(x => x.Description)));

    var roleAssignment = await manager.AddToRoleAsync(user, adminRole);
    if (!roleAssignment.Succeeded)
        throw new InvalidOperationException(
            "Falha ao atribuir papel Admin: " +
            string.Join("; ", roleAssignment.Errors.Select(x => x.Description)));

    await transaction.CommitAsync();
    Console.WriteLine($"Administrador provisionado: {email}");
    return;
}

app.Run();

public partial class Program { }
