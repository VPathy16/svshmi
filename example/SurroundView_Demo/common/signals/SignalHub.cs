using Godot;

/// <summary>
/// Autoload "SignalHub": the one place every feature reads vehicle data from.
/// </summary>
/// <remarks>
/// Each property is a typed data class from this folder. Features never talk to
/// each other; they read and listen here. Sources write here.
/// C#: SignalHub.Instance.Vehicle. GDScript: SignalHub.Vehicle.
/// </remarks>
public partial class SignalHub : Node
{
    /// <summary>The autoload itself, for C# callers.</summary>
    public static SignalHub Instance { get; private set; }

    public VehicleSignals Vehicle { get; private set; } = new();
    public CameraSignals Camera { get; private set; } = new();
    public SensorSignals Sensor { get; private set; } = new();

    public override void _EnterTree()
    {
        Instance = this;
    }
}
