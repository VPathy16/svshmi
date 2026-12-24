using System;
using System.Threading.Tasks;
using Godot;

/// <summary>
/// Interactive orbit camera + HUD controls for previewing addons/parking_guidelines/guidelines_on_plane.tscn.
/// Supports "-- --capture <out_dir>" to render verification screenshots automatically.
/// </summary>
public partial class DemoController : Node3D
{
    private ParkingGuidelinesOnPlane _guidelines;
    private Node3D _pivot;
    private Camera3D _camera;
    private HSlider _steerSlider;
    private Label _steerReadout;
    private CheckButton _autoSweepBtn;

    private float _yawDeg = 22.0f;
    private float _elevationDeg = 35.0f;
    private float _distanceM = 4.8f;
    private bool _autoSweep = true;
    private double _time;

    public override async void _Ready()
    {
        _guidelines = GetNode<ParkingGuidelinesOnPlane>("GuidelinesOnPlane");
        _pivot = GetNode<Node3D>("CameraPivot");
        _camera = GetNode<Camera3D>("CameraPivot/Camera3D");

        _steerSlider = GetNode<HSlider>("Hud/Bar/Margin/Row/SteerSlider");
        _steerReadout = GetNode<Label>("Hud/Bar/Margin/Row/SteerValue");
        _autoSweepBtn = GetNode<CheckButton>("Hud/Bar/Margin/Row/AutoSweep");

        var staticBtn = GetNode<CheckButton>("Hud/Bar/Margin/Row/StaticToggle");
        var dynamicBtn = GetNode<CheckButton>("Hud/Bar/Margin/Row/DynamicToggle");
        var reverseBtn = GetNode<CheckButton>("Hud/Bar/Margin/Row/ReverseToggle");
        var planeBtn = GetNode<CheckButton>("Hud/Bar/Margin/Row/PlaneToggle");

        _steerSlider.ValueChanged += (val) =>
        {
            if (_autoSweep)
            {
                _autoSweep = false;
                _autoSweepBtn.SetPressedNoSignal(false);
            }
            SetSteering((float)val);
        };
        _autoSweepBtn.Toggled += (on) => _autoSweep = on;
        staticBtn.Toggled += (on) => _guidelines.ShowStaticGuidelines = on;
        dynamicBtn.Toggled += (on) => _guidelines.ShowDynamicGuidelines = on;
        reverseBtn.Toggled += (on) =>
        {
            _guidelines.ReverseDirection = on;
            _guidelines.OriginOffsetZM = on ? -1.4f : 1.4f;
            ApplyCamera();
        };
        planeBtn.Toggled += (on) => _guidelines.ShowGroundPlane = on;

        ApplyCamera();

        string[] userArgs = OS.GetCmdlineUserArgs();
        int capIdx = Array.IndexOf(userArgs, "--capture");
        if (capIdx >= 0 && capIdx + 1 < userArgs.Length)
        {
            await CapturePreviewShotsAsync(userArgs[capIdx + 1]);
            GetTree().Quit(0);
        }
    }

    public override void _Process(double delta)
    {
        if (!_autoSweep) return;
        _time += delta;
        float angle = Mathf.Round(340.0f * Mathf.Sin((float)_time * 1.15f));
        _steerSlider.SetValueNoSignal(angle);
        SetSteering(angle);
    }

    public override void _UnhandledInput(InputEvent @event)
    {
        if (@event is InputEventMouseMotion motion && (motion.ButtonMask & MouseButtonMask.Left) != 0)
        {
            _yawDeg = Mathf.Wrap(_yawDeg - motion.Relative.X * 0.32f, -180.0f, 180.0f);
            _elevationDeg = Mathf.Clamp(_elevationDeg + motion.Relative.Y * 0.24f, 10.0f, 85.0f);
            ApplyCamera();
        }
        else if (@event is InputEventMouseButton btn && btn.Pressed)
        {
            if (btn.ButtonIndex == MouseButton.WheelUp)
            {
                _distanceM = Mathf.Clamp(_distanceM * 0.90f, 2.0f, 14.0f);
                ApplyCamera();
            }
            else if (btn.ButtonIndex == MouseButton.WheelDown)
            {
                _distanceM = Mathf.Clamp(_distanceM * 1.10f, 2.0f, 14.0f);
                ApplyCamera();
            }
        }
    }

    private void SetSteering(float deg)
    {
        _guidelines.SteeringAngleDeg = deg;
        _steerReadout.Text = $"{deg:+0;-0;0}°";
    }

    private void ApplyCamera()
    {
        _pivot.Position = Vector3.Zero;
        _pivot.RotationDegrees = new Vector3(-_elevationDeg, _yawDeg, 0.0f);
        _camera.Position = new Vector3(0.0f, 0.0f, _distanceM);
    }

    private async Task CapturePreviewShotsAsync(string outDir)
    {
        _autoSweep = false;
        _autoSweepBtn.SetPressedNoSignal(false);
        DirAccess.MakeDirRecursiveAbsolute(outDir);

        // Shot 1: Curved Left Turn (+280 deg) on Plane
        _yawDeg = 24.0f;
        _elevationDeg = 35.0f;
        _distanceM = 4.6f;
        _steerSlider.SetValueNoSignal(280.0);
        SetSteering(280.0f);
        ApplyCamera();
        await WaitFrames(6);
        GetViewport().GetTexture().GetImage().SavePng($"{outDir}/shader_plane_turn_left.png");

        // Shot 2: Straight (0 deg) showing both static & inset dynamic rails clearly
        _yawDeg = 0.0f;
        _elevationDeg = 42.0f;
        _distanceM = 4.5f;
        _steerSlider.SetValueNoSignal(0.0);
        SetSteering(0.0f);
        ApplyCamera();
        await WaitFrames(6);
        GetViewport().GetTexture().GetImage().SavePng($"{outDir}/shader_plane_straight.png");

        // Shot 3: Hard Right Turn (-380 deg)
        _yawDeg = -25.0f;
        _elevationDeg = 34.0f;
        _distanceM = 4.6f;
        _steerSlider.SetValueNoSignal(-380.0);
        SetSteering(-380.0f);
        ApplyCamera();
        await WaitFrames(6);
        GetViewport().GetTexture().GetImage().SavePng($"{outDir}/shader_plane_turn_right.png");
    }

    private async Task WaitFrames(int count)
    {
        for (int i = 0; i < count; i++)
            await ToSignal(GetTree(), SceneTree.SignalName.ProcessFrame);
    }
}
