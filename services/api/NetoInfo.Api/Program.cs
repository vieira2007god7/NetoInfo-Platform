var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();
var app = builder.Build();
app.UseExceptionHandler();
app.MapHealthChecks("/health");
app.MapGet("/api/v1/info", () => Results.Ok(new {
    product = "NetoInfo Platform",
    version = "0.1.0",
    stage = "foundation",
    status = "development"
}));
app.Run();
