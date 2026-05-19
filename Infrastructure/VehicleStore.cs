using System.Text.Json;
using System.Text.Json.Serialization;
using CarIsRD.Domain;

namespace CarIsRD.Infrastructure;

public sealed class VehicleStore
{
    private readonly string _path;
    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly JsonSerializerOptions _json = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public VehicleStore(IWebHostEnvironment env)
    {
        var dir = Path.Combine(env.ContentRootPath, "App_Data");
        Directory.CreateDirectory(dir);
        _path = Path.Combine(dir, "caris.json");
        if (!File.Exists(_path)) File.WriteAllText(_path, JsonSerializer.Serialize(Seed(), _json));
    }

    public async Task<CarIsData> ReadAsync()
    {
        await _gate.WaitAsync();
        try { return await LoadAsync(); }
        finally { _gate.Release(); }
    }

    public async Task<T> MutateAsync<T>(Func<CarIsData, T> action)
    {
        await _gate.WaitAsync();
        try
        {
            var data = await LoadAsync();
            var result = action(data);
            var temp = _path + ".tmp";
            await File.WriteAllTextAsync(temp, JsonSerializer.Serialize(data, _json));
            File.Move(temp, _path, true);
            return result;
        }
        finally { _gate.Release(); }
    }

    private async Task<CarIsData> LoadAsync()
    {
        await using var stream = File.OpenRead(_path);
        return await JsonSerializer.DeserializeAsync<CarIsData>(stream, _json) ?? new CarIsData();
    }

    private static CarIsData Seed()
    {
        var v1 = new Vehicle
        {
            Id = Guid.Parse("11111111-1111-1111-1111-111111111111"), Plate = "A123456", Vin = "JT2MA70L0H0123456", Make = "Toyota", Model = "Supra", Year = 1989,
            Color = "Rojo", Mileage = 142500, OwnerName = "Carlos Méndez", Verified = true, CreatedAt = DateTimeOffset.UtcNow.AddMonths(-8), UpdatedAt = DateTimeOffset.UtcNow.AddDays(-12),
            Events =
            [
                new() { Id = Guid.NewGuid(), Type = EventType.Registration, Title = "Registro validado", Description = "Datos del vehículo y propietario verificados.", Date = new DateOnly(2025, 11, 3), Provider = "CarIs RD", Mileage = 138000, Verified = true },
                new() { Id = Guid.NewGuid(), Type = EventType.Maintenance, Title = "Mantenimiento mayor", Description = "Cambio de aceite, filtros, correas y revisión de frenos.", Date = new DateOnly(2026, 2, 16), Provider = "Taller Apex", Mileage = 140220, Cost = 18500, Verified = true },
                new() { Id = Guid.NewGuid(), Type = EventType.Inspection, Title = "Inspección preventiva", Description = "Sin fallas críticas. Se recomienda sustituir bujes delanteros.", Date = new DateOnly(2026, 5, 8), Provider = "AutoCheck RD", Mileage = 142100, Cost = 3200, Verified = true }
            ]
        };
        var v2 = new Vehicle
        {
            Id = Guid.Parse("22222222-2222-2222-2222-222222222222"), Plate = "G654321", Vin = "1HGCM82633A004352", Make = "Honda", Model = "Accord", Year = 2018,
            Color = "Gris", Mileage = 88400, OwnerName = "María Santos", Verified = true, CreatedAt = DateTimeOffset.UtcNow.AddMonths(-4), UpdatedAt = DateTimeOffset.UtcNow.AddDays(-3),
            Events =
            [
                new() { Id = Guid.NewGuid(), Type = EventType.Insurance, Title = "Póliza renovada", Description = "Cobertura full vigente por 12 meses.", Date = new DateOnly(2026, 1, 10), Provider = "Seguros Horizonte", Mileage = 82000, Cost = 42500, Verified = true },
                new() { Id = Guid.NewGuid(), Type = EventType.Claim, Title = "Reclamación menor", Description = "Reparación de bumper trasero por impacto de baja velocidad.", Date = new DateOnly(2026, 4, 22), Provider = "Seguros Horizonte", Mileage = 86500, Cost = 28000, Verified = true }
            ]
        };
        var v3 = new Vehicle
        {
            Id = Guid.Parse("33333333-3333-3333-3333-333333333333"), Plate = "L908172", Vin = "KMHDH4AE1GU123456", Make = "Hyundai", Model = "Elantra", Year = 2016,
            Color = "Azul", Mileage = 120300, OwnerName = "Luis Peña", Verified = false, CreatedAt = DateTimeOffset.UtcNow.AddDays(-18), UpdatedAt = DateTimeOffset.UtcNow.AddDays(-18),
            Events = [new() { Id = Guid.NewGuid(), Type = EventType.Registration, Title = "Registro pendiente de validación", Description = "Pendiente confirmar documentos del propietario.", Date = DateOnly.FromDateTime(DateTime.Today.AddDays(-18)), Provider = "CarIs RD", Mileage = 120300, Verified = false }]
        };
        return new CarIsData { Vehicles = [v1, v2, v3] };
    }
}
