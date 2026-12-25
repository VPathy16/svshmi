using Godot;

/// <summary>
/// Autoload "MockPlayer": drives SignalHub with a looping timeline and
/// rendered camera frames, so every feature scene runs on a desk.
/// Set MockPlayer.Instance.Enabled = false once a real source writes to SignalHub.
/// </summary>
public partial class MockPlayer : Node
{
    public static MockPlayer Instance { get; private set; }

    private const float LoopSeconds = 36.0f;
    private const float ReverseUntil = 10.0f;
    private const float DriveOffFrom = 30.0f;
    private const float EarlyRvcUntil = 2.5f;
    private static readonly string[] Feeds =
    {
        "res://common/mock/feeds/front.jpg",
        "res://common/mock/feeds/rear.jpg",
        "res://common/mock/feeds/left.jpg",
        "res://common/mock/feeds/right.jpg",
    };

    private bool _enabled = true;
    private float _time;

    public bool Enabled
    {
        get => _enabled;
        set
        {
            _enabled = value;
            SetProcess(_enabled);
        }
    }

    public override void _EnterTree()
    {
        Instance = this;
    }

    public override void _Ready()
    {
        for (int cam = 0; cam < CameraSignals.CamCount; cam++)
        {
            if (ResourceLoader.Exists(Feeds[cam]))
            {
                SignalHub.Instance.Camera.SetFeed((Cam)cam, GD.Load<Texture2D>(Feeds[cam]));
            }
        }
        SetProcess(_enabled);
    }

    public override void _Process(double delta)
    {
        _time = Mathf.PosMod(_time + (float)delta, LoopSeconds);
        var hub = SignalHub.Instance;
        hub.Vehicle.Touch();
        bool reversing = _time < ReverseUntil;
        hub.Camera.EarlyRvc = _time < EarlyRvcUntil;
        hub.Vehicle.Gear = reversing ? Gear.Reverse : Gear.Drive;
        if (reversing)
            hub.Vehicle.Speed = 3.0f;
        else if (_time < DriveOffFrom)
            hub.Vehicle.Speed = (float)Mathf.Snapped(6.0 + 5.0 * Mathf.Sin(_time * 0.8), 0.1);
        else
            hub.Vehicle.Speed = (float)Mathf.Snapped(6.0 + (_time - DriveOffFrom) * 3.2, 0.1);
        hub.Vehicle.SteeringAngle = (float)Mathf.Snapped(260.0 * Mathf.Sin(_time * Mathf.Tau / 8.0), 0.5);
        if (_time >= 12.0f && _time < 15.0f)
            hub.Vehicle.TurnIndicator = TurnIndicator.Left;
        else if (_time >= 22.0f && _time < 25.0f)
            hub.Vehicle.TurnIndicator = TurnIndicator.Right;
        else
            hub.Vehicle.TurnIndicator = TurnIndicator.Off;
        hub.Camera.SetFault(Cam.Left, _time >= 17.5f && _time < 19.5f);
        if (CameraPipeline.Instance != null)
        {
            for (int cam = 0; cam < CameraSignals.CamCount; cam++)
            {
                if (!hub.Camera.GetFault((Cam)cam))
                    CameraPipeline.Instance.NotifyFrame(cam);
            }
        }
        for (int index = 0; index < SensorSignals.UltrasonicDistanceCount; index++)
            hub.Sensor.SetUltrasonicDistance(index, (float)Mathf.Snapped(1.0 + 0.8 * Mathf.Sin(_time * 0.9 + index * 0.55), 0.05));
        for (int side = 0; side < SensorSignals.CrossTrafficDistanceCount; side++)
            hub.Sensor.SetCrossTrafficDistance(side, (float)Mathf.Snapped(Mathf.Max(1.0, 11.0 + 10.0 * Mathf.Sin(_time * Mathf.Tau / 12.0 + side * 1.6)), 0.5));
        bool modWindow = (_time >= 3.0f && _time < 9.5f) || (_time >= 14.0f && _time < 17.2f);
        if (modWindow)
        {
            Cam modCam = _time < 10.0f ? Cam.Rear : Cam.Front;
            float phase = _time < 10.0f ? (_time - 3.0f) / 6.5f : (_time - 14.0f) / 3.2f;
            float ux = Mathf.Lerp(0.18f, 0.66f, phase);
            float dist = (float)Mathf.Snapped(1.35 + 1.15 * Mathf.Abs(phase - 0.5) * 2.0, 0.1);
            ParkAssistState.SetModDetection(true, modCam, new Rect2(ux, 0.44f, 0.16f, 0.30f), dist, "MOD · PEDESTRIAN");
        }
        else
        {
            ParkAssistState.ClearModDetection();
        }
    }
}
