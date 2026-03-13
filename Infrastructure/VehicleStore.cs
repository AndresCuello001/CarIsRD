using System.Text.Json;
using CarIsRD.Domain;

namespace CarIsRD.Infrastructure;

public sealed class VehicleStore
{
    private readonly string _path;
    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly JsonSerializerOptions _json = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true
    };

    public VehicleStore(IWebHostEnvironment env)
    {
        var dir = Path.Combine(env.ContentRootPath, "App_Data");
        Directory.CreateDirectory(dir);
        _path = Path.Combine(dir, "caris.json");
        if (!File.Exists(_path)) File.WriteAllText(_path, JsonSerializer.Serialize(new CarIsData(), _json));
    }

    public async Task<CarIsData> ReadAsync()
    {
        await _gate.WaitAsync();
        try { return await LoadAsync(); }
        finally { _gate.Release(); }
    }

    private async Task<CarIsData> LoadAsync()
    {
        await using var stream = File.OpenRead(_path);
        return await JsonSerializer.DeserializeAsync<CarIsData>(stream, _json) ?? new CarIsData();
    }

}
