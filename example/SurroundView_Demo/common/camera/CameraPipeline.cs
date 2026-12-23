using Godot;

/// <summary>
/// Autoload "CameraPipeline": unified HardwareBuffer camera pipeline &amp; frame-freeze watchdog.
/// Priority: 1. Native C++ GDExtension HardwareBufferCameraServer, 2. AndroidCameraSource, 3. MockPlayer.
/// </summary>
public partial class CameraPipeline : Node
{
    public static CameraPipeline Instance { get; private set; }

    [Signal] public delegate void BackendChangedEventHandler(string backendName);

    public const string PreferredPipeline = "auto";
    public const bool FrameWatchdogEnabled = true;
    public const ulong FrameTimeoutMs = 500;
    public static readonly Vector2I DefaultFrameSize = new(1280, 800);
    public const bool AutoDisableMock = true;

    public string ActiveBackend { get; private set; } = "mock";

    private Node _hwbufferServer;
    private AndroidCameraSource _android;
    private readonly ulong[] _lastFrameMs = new ulong[CameraSignals.CamCount];
    private readonly int[] _frameCounts = new int[CameraSignals.CamCount];
    private readonly float[] _fps = new float[CameraSignals.CamCount];
    private readonly bool[] _watchdogTripped = new bool[CameraSignals.CamCount];
    private float _fpsAccum;
    private bool _realFrameReceived;

    public override void _EnterTree()
    {
        Instance = this;
    }

    public override void _Ready()
    {
        ulong now = Time.GetTicksMsec();
        for (int i = 0; i < CameraSignals.CamCount; i++) _lastFrameMs[i] = now;
        SelectBackend();
    }

    private void SelectBackend()
    {
        if (PreferredPipeline != "mock_only" && ClassDB.ClassExists("HardwareBufferCameraServer") && ClassDB.CanInstantiate("HardwareBufferCameraServer"))
        {
            if (ClassDB.Instantiate("HardwareBufferCameraServer").AsGodotObject() is Node server)
            {
                _hwbufferServer = server;
                AddChild(_hwbufferServer);
                _hwbufferServer.Call("configure", DefaultFrameSize.X, DefaultFrameSize.Y);
                if (_hwbufferServer.HasSignal("frame_presented"))
                    _hwbufferServer.Connect("frame_presented", Callable.From<int, Texture2D>(OnHwbufferFrame));
                if (_hwbufferServer.HasSignal("camera_fault_changed"))
                    _hwbufferServer.Connect("camera_fault_changed", Callable.From<int, bool, string>(OnHwbufferFault));
                if (_hwbufferServer.Call("attach_to_hub").AsBool())
                {
                    ActiveBackend = "cpp_hwbuffer";
                    EmitSignal(SignalName.BackendChanged, ActiveBackend);
                    return;
                }
            }
        }
        if (PreferredPipeline != "mock_only" && (PreferredPipeline == "android_evs" || OS.GetName() == "Android"))
        {
            _android = new AndroidCameraSource();
            AddChild(_android);
            if (_android.Attach())
            {
                ActiveBackend = "android_evs";
                EmitSignal(SignalName.BackendChanged, ActiveBackend);
                return;
            }
        }
        ActiveBackend = "mock";
        EmitSignal(SignalName.BackendChanged, ActiveBackend);
    }

    private void OnHwbufferFrame(int cam, Texture2D texture)
    {
        if (!_realFrameReceived && AutoDisableMock)
        {
            _realFrameReceived = true;
            if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = false;
        }
        if (texture != null && cam >= 0 && cam < CameraSignals.CamCount)
            SignalHub.Instance.Camera.SetFeed((Cam)cam, texture);
        NotifyFrame(cam);
    }

    private void OnHwbufferFault(int cam, bool faulted, string reason)
    {
        if (cam < 0 || cam >= CameraSignals.CamCount) return;
        SignalHub.Instance.Camera.SetFault((Cam)cam, faulted);
        if (faulted)
            SignalHub.Instance.RecordFault($"HWBUF_FAULT_{cam}", string.IsNullOrEmpty(reason) ? "HardwareBuffer camera fault" : reason);
    }

    /// <summary>Called by any camera backend (C++ HardwareBuffer, EVS, V4L2, MockPlayer) whenever a fresh frame lands.</summary>
    public void NotifyFrame(int cam)
    {
        if (cam < 0 || cam >= CameraSignals.CamCount) return;
        _lastFrameMs[cam] = Time.GetTicksMsec();
        _frameCounts[cam]++;
        if (_watchdogTripped[cam])
        {
            _watchdogTripped[cam] = false;
            SignalHub.Instance.Camera.SetFault((Cam)cam, false);
        }
    }

    public float GetCameraFps(int cam) => cam >= 0 && cam < _fps.Length ? _fps[cam] : 0.0f;

    public override void _Process(double delta)
    {
        _fpsAccum += (float)delta;
        if (_fpsAccum >= 1.0f)
        {
            for (int cam = 0; cam < CameraSignals.CamCount; cam++)
            {
                _fps[cam] = _frameCounts[cam] / _fpsAccum;
                _frameCounts[cam] = 0;
            }
            _fpsAccum = 0.0f;
        }
        if (!FrameWatchdogEnabled || ActiveBackend == "mock") return;
        ulong now = Time.GetTicksMsec();
        for (int cam = 0; cam < CameraSignals.CamCount; cam++)
        {
            if (now - _lastFrameMs[cam] > FrameTimeoutMs && !SignalHub.Instance.Camera.GetFault((Cam)cam))
            {
                _watchdogTripped[cam] = true;
                SignalHub.Instance.Camera.SetFault((Cam)cam, true);
                SignalHub.Instance.RecordFault($"CAM_FREEZE_{cam}", $"Frame stream timeout (>{FrameTimeoutMs} ms)");
            }
        }
    }
}
