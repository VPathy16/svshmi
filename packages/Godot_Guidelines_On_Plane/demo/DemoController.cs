using System;
using System.Threading.Tasks;
using Godot;

/// <summary>
/// Interactive orbit camera + HUD controls for previewing addons/parking_guidelines/guidelines_on_plane.tscn
/// (including live Fisheye Distortion &amp; Barrel k1 sliders applied ONLY to the guideline plane).
/// </summary>
public partial class DemoController : Node3D
{
    private ParkingGuidelinesOnPlane _guidelines;
    private Node3D _pivot;
    private Camera3D _camera;
    private HSlider _steerSlider;
    private Label _steerReadout;
    private HSlider _k1Slider;
    private Label _k1Readout;
    private CheckButton _autoSweepBtn;
    private CheckButton _fisheyeBtn;

    private float _yawDeg = 0.0f;
    private float _elevationDeg = 28.0f;
    private float _distanceM = 4.2f;
    private bool _autoSweep = true;
    private double _time;

    public override async void _Ready()
    {
        _guidelines = GetNode<ParkingGuidelinesOnPlane>("GuidelinesOnPlane");
        _pivot = GetNode<Node3D>("CameraPivot");
        _camera = GetNode<Camera3D>("CameraPivot/Camera3D");

        _steerSlider = GetNode<HSlider>("Hud/Bar/Margin/Col/Row1/SteerSlider");
        _steerReadout = GetNode<Label>("Hud/Bar/Margin/Col/Row1/SteerValue");
        _autoSweepBtn = GetNode<CheckButton>("Hud/Bar/Margin/Col/Row1/AutoSweep");

        var staticBtn = GetNode<CheckButton>("Hud/Bar/Margin/Col/Row1/StaticToggle");
        var dynamicBtn = GetNode<CheckButton>("Hud/Bar/Margin/Col/Row1/DynamicToggle");
        var reverseBtn = GetNode<CheckButton>("Hud/Bar/Margin/Col/Row1/ReverseToggle");
        var planeBtn = GetNode<CheckButton>("Hud/Bar/Margin/Col/Row1/PlaneToggle");

        _fisheyeBtn = GetNode<CheckButton>("Hud/Bar/Margin/Col/Row2/FisheyeToggle");
        _k1Slider = GetNode<HSlider>("Hud/Bar/Margin/Col/Row2/K1Slider");
        _k1Readout = GetNode<Label>("Hud/Bar/Margin/Col/Row2/K1Value");
        var bowSlider = GetNode<HSlider>("Hud/Bar/Margin/Col/Row2/BowSlider");
        var bowReadout = GetNode<Label>("Hud/Bar/Margin/Col/Row2/BowValue");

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

        _fisheyeBtn.Toggled += (on) => _guidelines.FisheyeEnabled = on;
        _k1Slider.ValueChanged += (val) =>
        {
            _guidelines.FisheyeK1 = (float)val;
            _k1Readout.Text = $"k1={val:+0.00;-0.00;0.00}";
        };
        bowSlider.ValueChanged += (val) =>
        {
            _guidelines.PlaneBarrelBow = (float)val;
            bowReadout.Text = $"bow={val:+0.00;-0.00;0.00}";
        };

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
                _distanceM = Mathf.Clamp(_distanceM * 0.90f, 1.8f, 14.0f);
                ApplyCamera();
            }
            else if (btn.ButtonIndex == MouseButton.WheelDown)
            {
                _distanceM = Mathf.Clamp(_distanceM * 1.10f, 1.8f, 14.0f);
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

        // Shot 1: Wide-angle rear-camera POV with Fisheye OFF (straight rectilinear rails)
        _camera.Fov = 72.0f;
        _yawDeg = 0.0f;
        _elevationDeg = 27.0f;
        _distanceM = 2.55f;
        _guidelines.FisheyeEnabled = false;
        _fisheyeBtn.SetPressedNoSignal(false);
        _steerSlider.SetValueNoSignal(240.0);
        SetSteering(240.0f);
        ApplyCamera();
        await WaitFrames(6);
        GetViewport().GetTexture().GetImage().SavePng($"{outDir}/fisheye_off_rectilinear.png");

        // Shot 2: Exact same camera POV with Fisheye ON on the Guideline Plane (barrel-curved rails & rungs!)
        _guidelines.FisheyeEnabled = true;
        _guidelines.FisheyeEquidistant = 0.85f;
        _guidelines.FisheyeK1 = -0.26f;
        _guidelines.FisheyeK2 = 0.04f;
        _fisheyeBtn.SetPressedNoSignal(true);
        _k1Slider.SetValueNoSignal(-0.26);
        _k1Readout.Text = "k1=-0.26";
        ApplyCamera();
        await WaitFrames(6);
        GetViewport().GetTexture().GetImage().SavePng($"{outDir}/fisheye_on_guideline_plane.png");
    }

    private async Task WaitFrames(int count)
    {
        for (int i = 0; i < count; i++)
            await ToSignal(GetTree(), SceneTree.SignalName.ProcessFrame);
    }
}
