using System;
using System.Net;
using System.Net.Sockets;
using System.Text;
using Godot;
using Godot.Collections;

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
/// Includes a built-in non-blocking localhost UDP JSON telemetry receiver (127.0.0.1:45770)
/// compatible with svs::VehicleBusUdpPublisher (svs_vehicle_bus_api.h), SocketCAN bridges, and VHAL forwarders.
/// </summary>
/// <remarks>
/// Streams Android CarPropertyManager (PERF_VEHICLE_SPEED, GEAR_SELECTION, PERF_STEERING_ANGLE, TURN_SIGNAL_STATE) via localhost UDP JSON (127.0.0.1:45770) or direct PushVehicleTelemetry() calls.
/// </remarks>
public partial class PlatformBridge : Node, IPlatformBridge
{
    [Signal] public delegate void ConnectionChangedEventHandler(bool connected);

    public const string TargetPlatform = "android_vhal";
    public const int DefaultUdpPort = 45770;

    [Export] public bool EnableUdpTransport { get; set; } = true;
    [Export] public int UdpListenPort { get; set; } = DefaultUdpPort;
    [Export] public bool AutoConnectOnReady { get; set; } = false;

    public bool IsBridgeConnected { get; private set; }
    public int BoundUdpPort { get; private set; }
    public ulong PacketsReceived { get; private set; }

    private UdpClient _udp;

    public override void _Ready()
    {
        if (AutoConnectOnReady)
            ConnectBridge();
    }

    public override void _ExitTree()
    {
        DisconnectBridge();
    }

    public override void _Process(double _delta)
    {
        if (IsBridgeConnected)
            PollTransport();
    }

    public bool ConnectBridge()
    {
        if (IsBridgeConnected) return true;
        if (!StartTransport()) return false;
        IsBridgeConnected = true;
        if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = false;
        EmitSignal(SignalName.ConnectionChanged, true);
        return true;
    }

    public void DisconnectBridge()
    {
        if (!IsBridgeConnected) return;
        StopTransport();
        IsBridgeConnected = false;
        BoundUdpPort = 0;
        EmitSignal(SignalName.ConnectionChanged, false);
    }

    /// <summary>Binds non-blocking loopback UDP socket (127.0.0.1:UdpListenPort) or custom subclass transport.</summary>
    protected virtual bool StartTransport()
    {
        if (!EnableUdpTransport) return false;
        try
        {
            _udp = new UdpClient(new IPEndPoint(IPAddress.Loopback, Mathf.Max(0, UdpListenPort)));
            _udp.Client.Blocking = false;
            BoundUdpPort = (_udp.Client.LocalEndPoint as IPEndPoint)?.Port ?? UdpListenPort;
            return true;
        }
        catch (SocketException)
        {
            _udp?.Dispose();
            _udp = null;
            return false;
        }
    }

    /// <summary>Releases loopback UDP socket or subclass native handles.</summary>
    protected virtual void StopTransport()
    {
        if (_udp != null)
        {
            _udp.Close();
            _udp.Dispose();
            _udp = null;
        }
    }

    /// <summary>Drains up to 32 queued UDP datagrams per frame without blocking the render thread.</summary>
    public int PollTransport()
    {
        if (_udp == null) return 0;
        int drained = 0;
        var remote = new IPEndPoint(IPAddress.Any, 0);
        while (drained < 32 && _udp.Available > 0)
        {
            try
            {
                byte[] bytes = _udp.Receive(ref remote);
                if (bytes != null && bytes.Length > 0 && ApplyJsonTelemetry(Encoding.UTF8.GetString(bytes)))
                {
                    PacketsReceived++;
                    drained++;
                }
            }
            catch (SocketException)
            {
                break;
            }
        }
        return drained;
    }

    /// <summary>Applies a JSON telemetry frame onto SignalHub (e.g. {"speed":12.4,"gear":"R","steer":-18.0}).</summary>
    public bool ApplyJsonTelemetry(string jsonText)
    {
        if (string.IsNullOrWhiteSpace(jsonText)) return false;
        var hub = SignalHub.Instance;
        if (hub == null) return false;
        Variant parsed = Json.ParseString(jsonText);
        if (parsed.VariantType != Variant.Type.Dictionary) return false;
        Godot.Collections.Dictionary dict = parsed.AsGodotDictionary();
        hub.Post(() =>
        {
            if (dict.ContainsKey("speed")) hub.Vehicle.Speed = (float)dict["speed"].AsDouble();
            if (dict.ContainsKey("gear"))
            {
                Variant gv = dict["gear"];
                if (gv.VariantType == Variant.Type.String)
                {
                    string gs = gv.AsString().ToUpperInvariant();
                    hub.Vehicle.Gear = gs.StartsWith("R") ? Gear.Reverse : gs.StartsWith("N") ? Gear.Neutral : gs.StartsWith("D") ? Gear.Drive : Gear.Park;
                }
                else
                {
                    int gi = Mathf.Clamp(gv.AsInt32(), 0, 3);
                    hub.Vehicle.Gear = (Gear)gi;
                }
            }
            if (dict.ContainsKey("steer")) hub.Vehicle.SteeringAngle = (float)dict["steer"].AsDouble();
            if (dict.ContainsKey("turn"))
            {
                Variant tv = dict["turn"];
                if (tv.VariantType == Variant.Type.String)
                {
                    string ts = tv.AsString().ToUpperInvariant();
                    hub.Vehicle.TurnIndicator = ts.StartsWith("L") ? TurnIndicator.Left : ts.StartsWith("R") ? TurnIndicator.Right : TurnIndicator.Off;
                }
                else
                {
                    hub.Vehicle.TurnIndicator = (TurnIndicator)Mathf.Clamp(tv.AsInt32(), 0, 2);
                }
            }
            string ussKey = dict.ContainsKey("uss") ? "uss" : (dict.ContainsKey("ultrasonic") ? "ultrasonic" : string.Empty);
            if (ussKey.Length > 0 && dict[ussKey].VariantType == Variant.Type.Array)
            {
                Godot.Collections.Array arr = dict[ussKey].AsGodotArray();
                int n = Mathf.Min(arr.Count, SensorSignals.UltrasonicDistanceCount);
                for (int i = 0; i < n; i++)
                    hub.Sensor.SetUltrasonicDistance(i, (float)arr[i].AsDouble());
            }
            if (dict.ContainsKey("early_rvc")) hub.Camera.EarlyRvc = dict["early_rvc"].AsBool();
            if (dict.ContainsKey("cam_fault") && dict["cam_fault"].VariantType == Variant.Type.Dictionary)
            {
                Godot.Collections.Dictionary cf = dict["cam_fault"].AsGodotDictionary();
                if (cf.ContainsKey("front")) hub.Camera.SetFault(Cam.Front, cf["front"].AsBool());
                if (cf.ContainsKey("rear")) hub.Camera.SetFault(Cam.Rear, cf["rear"].AsBool());
                if (cf.ContainsKey("left")) hub.Camera.SetFault(Cam.Left, cf["left"].AsBool());
                if (cf.ContainsKey("right")) hub.Camera.SetFault(Cam.Right, cf["right"].AsBool());
            }
            if (dict.ContainsKey("mod_cam"))
            {
                int mc = dict["mod_cam"].AsInt32();
                if (mc >= 0 && mc < 4)
                {
                    float md = dict.ContainsKey("mod_dist") ? (float)dict["mod_dist"].AsDouble() : 1.8f;
                    var box = new Rect2(0.40f, 0.44f, 0.20f, 0.32f);
                    if (dict.ContainsKey("mod_box") && dict["mod_box"].VariantType == Variant.Type.Array)
                    {
                        Godot.Collections.Array mb = dict["mod_box"].AsGodotArray();
                        if (mb.Count >= 4)
                            box = new Rect2((float)mb[0].AsDouble(), (float)mb[1].AsDouble(), (float)mb[2].AsDouble(), (float)mb[3].AsDouble());
                    }
                    ParkAssistState.SetModDetection(true, (Cam)mc, box, md, "MOD · HAZARD");
                }
                else
                {
                    ParkAssistState.ClearModDetection();
                }
            }
            if (dict.ContainsKey("apa_bay"))
                ParkAssistState.SelectBay(dict["apa_bay"].AsInt32());
            if (dict.ContainsKey("service_cal") && ViewState.Instance != null)
                ViewState.Instance.SetServiceCalibrationOpen(dict["service_cal"].AsBool());
            if (dict.ContainsKey("night_mode") && ViewState.Instance?.Settings != null)
                ViewState.Instance.Settings.NightMode = dict["night_mode"].AsBool();
            if (dict.ContainsKey("optics_mode") && ViewState.Instance?.Settings != null)
                ViewState.Instance.Settings.OpticsMode = dict["optics_mode"].AsInt32();
            if (dict.ContainsKey("fault_code"))
                hub.RecordFault(dict["fault_code"].AsString(), dict.ContainsKey("fault_msg") ? dict["fault_msg"].AsString() : "External bus fault");
        });
        return true;
    }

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
