using System;
using Godot;

/// <summary>
/// Contract for a production vehicle telemetry bridge (Android Automotive (VHAL + EVS)).
/// </summary>
public interface IPlatformBridge
{
    bool IsBridgeConnected { get; }
    bool ConnectBridge();
    void DisconnectBridge();
}

/// <summary>
/// Production bridge adapter for Android Automotive (VHAL + EVS).
/// </summary>
/// <remarks>
/// Wire Android CarPropertyManager (PERF_VEHICLE_SPEED, GEAR_SELECTION, PERF_STEERING_ANGLE, TURN_SIGNAL_STATE) via a Godot Android Plugin calling PushVehicleTelemetry().
/// Attach this node to your boot scene or register it as an autoload once target bindings are wired.
/// </remarks>
public partial class PlatformBridge : Node, IPlatformBridge
{
    [Signal] public delegate void ConnectionChangedEventHandler(bool connected);

    public const string TargetPlatform = "android_vhal";

    public bool IsBridgeConnected { get; private set; }

    public bool ConnectBridge()
    {
        if (IsBridgeConnected) return true;
        if (!StartTransport()) return false;
        IsBridgeConnected = true;
        // Disable desktop MockPlayer once real target telemetry is active.
        var mock = GetNodeOrNull<Node>("/root/MockPlayer");
        mock?.Set("enabled", false);
        EmitSignal(SignalName.ConnectionChanged, true);
        return true;
    }

    public void DisconnectBridge()
    {
        if (!IsBridgeConnected) return;
        StopTransport();
        IsBridgeConnected = false;
        EmitSignal(SignalName.ConnectionChanged, false);
    }

    /// <summary>Override or bind native transport initialization here.</summary>
    protected virtual bool StartTransport() => false;

    /// <summary>Override to release native sockets, VHAL listeners, or CAN handles.</summary>
    protected virtual void StopTransport() { }

    /// <summary>Thread-safe telemetry push from native middleware callbacks.</summary>
    public void PushVehicleTelemetry(float speedKmh, Gear gear, float steeringDeg)
    {
        var hub = SignalHub.Instance;
        if (hub == null) return;
        hub.Post(() =>
        {
            hub.Vehicle.Speed = speedKmh;
            hub.Vehicle.Gear = gear;
            hub.Vehicle.SteeringAngle = steeringDeg;
        });
    }

    /// <summary>Thread-safe camera health callback from EVS / V4L2 camera daemon.</summary>
    public void PushCameraFault(Cam cam, bool faulted, string reason = "")
    {
        var hub = SignalHub.Instance;
        if (hub == null) return;
        hub.Post(() =>
        {
            hub.Camera.SetFault(cam, faulted);
            if (faulted) hub.RecordFault($"CAM_FAULT_{(int)cam}", string.IsNullOrEmpty(reason) ? $"{cam} camera fault" : reason);
        });
    }

    /// <summary>Updates Early RVC boot handoff state from the early camera service.</summary>
    public void PushEarlyRvc(bool active)
    {
        var hub = SignalHub.Instance;
        if (hub == null) return;
        hub.Post(() =>
        {
            hub.Camera.EarlyRvc = active;
        });
    }
}
