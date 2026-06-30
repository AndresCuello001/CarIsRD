using System.Text.Json.Serialization;
using CarIsRD.Domain;
using CarIsRD.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));
builder.Services.AddSingleton<VehicleStore>();
builder.Services.AddProblemDetails();

var app = builder.Build();
app.UseExceptionHandler();
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api/health", () => Results.Ok(new { status = "healthy", product = "CarIs RD", utc = DateTimeOffset.UtcNow }));

app.MapGet("/api/dashboard", async (VehicleStore store) =>
{
    var data = await store.ReadAsync();
    var events = data.Vehicles.SelectMany(v => v.Events).ToList();
    return Results.Ok(new
    {
        vehicles = data.Vehicles.Count,
        verified = data.Vehicles.Count(v => v.Verified),
        incidents = events.Count(e => e.Type is EventType.Incident or EventType.Claim),
        records = events.Count,
        recent = events.OrderByDescending(e => e.Date).Take(5)
            .Select(e => new { e.Id, e.Type, e.Title, e.Date, e.Provider, vehicle = data.Vehicles.First(v => v.Events.Any(x => x.Id == e.Id)).DisplayName })
    });
});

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

app.MapPost("/api/vehicles", async (CreateVehicleRequest request, VehicleStore store) =>
{
    var errors = request.Validate();
    if (errors.Count > 0) return Results.ValidationProblem(errors);

    try
    {
        var vehicle = await store.MutateAsync(data =>
        {
            if (data.Vehicles.Any(v => v.Plate.Equals(request.Plate.Trim(), StringComparison.OrdinalIgnoreCase)))
                throw new DomainException("Ya existe un vehículo con esa placa.");
            if (data.Vehicles.Any(v => v.Vin.Equals(request.Vin.Trim(), StringComparison.OrdinalIgnoreCase)))
                throw new DomainException("Ya existe un vehículo con ese VIN.");
            var now = DateTimeOffset.UtcNow;
            var item = new Vehicle
            {
                Id = Guid.NewGuid(), Plate = request.Plate.Trim().ToUpperInvariant(), Vin = request.Vin.Trim().ToUpperInvariant(),
                Make = request.Make.Trim(), Model = request.Model.Trim(), Year = request.Year, Color = request.Color.Trim(),
                Mileage = request.Mileage, OwnerName = request.OwnerName.Trim(), Verified = false, CreatedAt = now, UpdatedAt = now
            };
            item.Events.Add(new VehicleEvent { Id = Guid.NewGuid(), Type = EventType.Registration, Title = "Vehículo registrado", Description = "Registro inicial creado en CarIs RD.", Date = DateOnly.FromDateTime(DateTime.Today), Provider = "CarIs RD", Mileage = request.Mileage, Verified = true });
            data.Vehicles.Add(item);
            return item;
        });
        return Results.Created($"/api/vehicles/{vehicle.Id}", vehicle);
    }
    catch (DomainException ex) { return Results.Conflict(new { message = ex.Message }); }
});

app.MapPost("/api/vehicles/{id:guid}/events", async (Guid id, CreateVehicleEventRequest request, VehicleStore store) =>
{
    var errors = request.Validate();
    if (errors.Count > 0) return Results.ValidationProblem(errors);
    try
    {
        var evt = await store.MutateAsync(data =>
        {
            var vehicle = data.Vehicles.FirstOrDefault(v => v.Id == id) ?? throw new DomainException("Vehículo no encontrado.");
            if (request.Mileage < vehicle.Mileage) throw new DomainException("El kilometraje no puede ser menor al registrado actualmente.");
            var item = new VehicleEvent
            {
                Id = Guid.NewGuid(), Type = request.Type, Title = request.Title.Trim(), Description = request.Description.Trim(),
                Date = request.Date, Provider = request.Provider.Trim(), Mileage = request.Mileage, Cost = request.Cost, Verified = request.Verified
            };
            vehicle.Events.Add(item);
            vehicle.Mileage = Math.Max(vehicle.Mileage, item.Mileage);
            vehicle.UpdatedAt = DateTimeOffset.UtcNow;
            return item;
        });
        return Results.Created($"/api/vehicles/{id}", evt);
    }
    catch (DomainException ex) { return ex.Message.Contains("encontrado") ? Results.NotFound(new { message = ex.Message }) : Results.Conflict(new { message = ex.Message }); }
});

app.MapFallbackToFile("index.html");
app.Run();

public partial class Program { }
