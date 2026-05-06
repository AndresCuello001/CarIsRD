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
public sealed class DomainException(string message) : Exception(message);

public sealed record CreateVehicleRequest(string Plate, string Vin, string Make, string Model, int Year, string Color, int Mileage, string OwnerName)
{
    public Dictionary<string, string[]> Validate()
    {
        var e = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(Plate) || Plate.Trim().Length < 5) e["plate"] = ["La placa debe tener al menos 5 caracteres."];
        if (string.IsNullOrWhiteSpace(Vin) || Vin.Trim().Length != 17) e["vin"] = ["El VIN debe tener exactamente 17 caracteres."];
        if (string.IsNullOrWhiteSpace(Make)) e["make"] = ["La marca es requerida."];
        if (string.IsNullOrWhiteSpace(Model)) e["model"] = ["El modelo es requerido."];
        if (Year < 1950 || Year > DateTime.Today.Year + 1) e["year"] = ["El año no es válido."];
        if (Mileage < 0) e["mileage"] = ["El kilometraje no puede ser negativo."];
        if (string.IsNullOrWhiteSpace(OwnerName)) e["ownerName"] = ["El propietario es requerido."];
        return e;
    }
}

public sealed record CreateVehicleEventRequest(EventType Type, string Title, string Description, DateOnly Date, string Provider, int Mileage, decimal? Cost, bool Verified)
{
    public Dictionary<string, string[]> Validate()
    {
        var e = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(Title)) e["title"] = ["El título es requerido."];
        if (string.IsNullOrWhiteSpace(Description)) e["description"] = ["La descripción es requerida."];
        if (Date > DateOnly.FromDateTime(DateTime.Today)) e["date"] = ["La fecha no puede estar en el futuro."];
        if (string.IsNullOrWhiteSpace(Provider)) e["provider"] = ["El proveedor es requerido."];
        if (Mileage < 0) e["mileage"] = ["El kilometraje no puede ser negativo."];
        if (Cost < 0) e["cost"] = ["El costo no puede ser negativo."];
        return e;
    }
}
