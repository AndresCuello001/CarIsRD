namespace CarIsRD.Domain;

public enum EventType { Registration, Maintenance, Inspection, Insurance, Claim, Incident, Ownership }

public sealed class Vehicle
{
    public Guid Id { get; set; }
    public string Plate { get; set; } = "";
    public string Vin { get; set; } = "";
    public string Make { get; set; } = "";
    public string Model { get; set; } = "";
    public int Year { get; set; }
    public string Color { get; set; } = "";
    public int Mileage { get; set; }
    public string OwnerName { get; set; } = "";
    public bool Verified { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public List<VehicleEvent> Events { get; set; } = [];
    public string DisplayName => $"{Year} {Make} {Model}";
}

public sealed class VehicleEvent
{
    public Guid Id { get; set; }
    public EventType Type { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public DateOnly Date { get; set; }
    public string Provider { get; set; } = "";
    public int Mileage { get; set; }
    public decimal? Cost { get; set; }
    public bool Verified { get; set; }
}

public sealed class CarIsData { public List<Vehicle> Vehicles { get; set; } = []; }
