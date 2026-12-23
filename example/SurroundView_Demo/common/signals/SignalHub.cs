using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using Godot;

/// <summary>
/// Autoload "SignalHub": the single source of truth for vehicle telemetry, camera feeds,
/// signal freshness watchdogs, thread-safe native ingestion, and diagnostic fault logs.
/// </summary>
/// <remarks>
/// Features never communicate with each other; they read and listen here.
/// C#: SignalHub.Instance.Vehicle. GDScript: SignalHub.Vehicle.
/// </remarks>
public partial class SignalHub : Node
{
    /// <summary>The autoload itself, for C# callers.</summary>
    public static SignalHub Instance { get; private set; }

    public const ulong SignalTimeoutMs = 1000;
    public const int MaxFaultHistory = 32;

    [Signal] public delegate void SystemDegradedChangedEventHandler(bool degraded, string reason);
    [Signal] public delegate void FaultRecordedEventHandler(string code, string message);

    public VehicleSignals Vehicle { get; private set; } = new();
    public CameraSignals Camera { get; private set; } = new();
    public SensorSignals Sensor { get; private set; } = new();

    private readonly ConcurrentQueue<Action> _pendingUpdates = new();
    private readonly Queue<string> _faultLog = new();
    private bool _systemDegraded = false;
    private string _degradedReason = string.Empty;
    private bool _watchdogEnabled = true;

    /// <summary>True when a critical vehicle signal is stale or an active camera reports a fault.</summary>
    public bool SystemDegraded => _systemDegraded;

    /// <summary>Human-readable summary of the active safety degradation, or empty when nominal.</summary>
    public string DegradedReason => _degradedReason;

    /// <summary>Enable or disable the signal freshness watchdog at runtime.</summary>
    public bool WatchdogEnabled { get => _watchdogEnabled; set => _watchdogEnabled = value; }

    public override void _EnterTree()
    {
        Instance = this;
    }

    public override void _Ready()
    {
        Camera.FaultChanged += (_, _) => EvaluateHealth();
        Vehicle.QualityChanged += (_) => EvaluateHealth();
        Camera.QualityChanged += (_) => EvaluateHealth();
        Sensor.QualityChanged += (_) => EvaluateHealth();
    }

    public override void _Process(double delta)
    {
        int budget = 128;
        while (budget-- > 0 && _pendingUpdates.TryDequeue(out var update))
        {
            update();
        }
        if (_watchdogEnabled)
        {
            ulong now = Time.GetTicksMsec();
            if (now - Vehicle.LastUpdatedMsec > SignalTimeoutMs)
            {
                if (Vehicle.Quality != SignalQuality.Stale)
                {
                    Vehicle.Quality = SignalQuality.Stale;
                    RecordFault("SIG_STALE_VEH", "Vehicle telemetry timeout exceeded");
                }
            }
        }
    }

    /// <summary>Thread-safe entry point for VHAL, SOME/IP, or CAN reader threads.</summary>
    public void Post(Action update)
    {
        if (update != null) _pendingUpdates.Enqueue(update);
    }

    /// <summary>Appends a timestamped entry to the bounded diagnostic ring buffer.</summary>
    public void RecordFault(string code, string message)
    {
        string entry = $"[{Time.GetTicksMsec()}ms] {code}: {message}";
        if (_faultLog.Count >= MaxFaultHistory) _faultLog.Dequeue();
        _faultLog.Enqueue(entry);
        EmitSignal(SignalName.FaultRecorded, code, message);
    }

    /// <summary>Returns the recent diagnostic fault history for the engineering HUD.</summary>
    public string[] GetFaultHistory()
    {
        var arr = new string[_faultLog.Count];
        _faultLog.CopyTo(arr, 0);
        return arr;
    }

    public void EvaluateHealth()
    {
        var reasons = new List<string>();
        if (Vehicle.Quality == SignalQuality.Stale) reasons.Add("Vehicle bus timeout");
        if (Vehicle.Quality == SignalQuality.Fault) reasons.Add("Vehicle signal fault");
        for (int i = 0; i < CameraSignals.CamCount; i++)
        {
            if (Camera.GetFault((Cam)i)) reasons.Add($"{(Cam)i} camera unavailable");
        }
        bool degraded = reasons.Count > 0;
        string summary = degraded ? string.Join(" • ", reasons) : string.Empty;
        if (_systemDegraded == degraded && _degradedReason == summary) return;
        _systemDegraded = degraded;
        _degradedReason = summary;
        EmitSignal(SignalName.SystemDegradedChanged, degraded, summary);
    }
}
