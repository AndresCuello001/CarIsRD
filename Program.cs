using CarIsRD.Domain;
using CarIsRD.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<VehicleStore>();

var app = builder.Build();

app.MapGet("/api/health", () => Results.Ok(new { status = "healthy", product = "CarIs RD", utc = DateTimeOffset.UtcNow }));

app.MapGet("/api/vehicles", async (string? query, VehicleStore store) =>
{
    var data = await store.ReadAsync();
    IEnumerable<Vehicle> result = data.Vehicles;
    if (!string.IsNullOrWhiteSpace(query))
    {
        var q = query.Trim();
        result = result.Where(v =>
            v.Plate.Contains(q, StringComparison.OrdinalIgnoreCase) ||
            v.Vin.Contains(q, StringComparison.OrdinalIgnoreCase) ||
            v.Make.Contains(q, StringComparison.OrdinalIgnoreCase) ||
            v.Model.Contains(q, StringComparison.OrdinalIgnoreCase));
    }
    return Results.Ok(result.OrderByDescending(v => v.UpdatedAt));
});

app.MapGet("/api/vehicles/{id:guid}", async (Guid id, VehicleStore store) =>
{
    var data = await store.ReadAsync();
    var vehicle = data.Vehicles.FirstOrDefault(v => v.Id == id);
    return vehicle is null ? Results.NotFound(new { message = "Vehículo no encontrado." }) : Results.Ok(vehicle);
});

app.Run();

public partial class Program { }
