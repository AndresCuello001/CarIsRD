var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

app.MapGet("/api/health", () => Results.Ok(new { status = "healthy", product = "CarIs RD", utc = DateTimeOffset.UtcNow }));

app.Run();

public partial class Program { }
