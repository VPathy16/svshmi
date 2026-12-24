using System.Collections.Generic;
using Godot;

/// <summary>
/// 3D view: the 2024 Model 3 Highland inside a seamless angular-sector bowl with
/// studio softbox IBL reflections, 3D ultrasonic PDC light-curtains, ClearSight
/// Transparent Chassis mode, and live wheel/lamp physics.
/// </summary>
public partial class View3D : Control
{
    private static readonly Shader Projection = GD.Load<Shader>("res://common/bowl/bowl_projection.gdshader");
    private static readonly StringName[] Feeds = { "feed_front", "feed_rear", "feed_left", "feed_right" };
    private const double SnapSeconds = 0.35;
    private const string CarGlbPath = "res://common/car/car_suv.glb";

    [ExportGroup("Bowl")]
    [Export] public float FloorRadiusM { get; set; } = 5.0f;
    [Export] public float RimRadiusM { get; set; } = 10.5f;
    [Export] public float BowlHeightM { get; set; } = 3.4f;
    [Export] public Color FadeColor { get; set; } = new Color(0.02f, 0.026f, 0.038f, 1.0f);
    [ExportGroup("Orbit")]
    [Export] public float YawDeg { get; set; } = -32.0f;
    [Export(PropertyHint.Range, "12.0,85.0")] public float ElevationDeg { get; set; } = 28.0f;
    [Export(PropertyHint.Range, "12.0,85.0")] public float AngleElevationDeg { get; set; } = 28.0f;
    [Export] public float DistanceM { get; set; } = 9.75f;
    [Export] public float MinDistanceM { get; set; } = 5.75f;
    [Export] public float MaxDistanceM { get; set; } = 16.0f;
    [ExportGroup("Car")]
    [Export] public float CarLengthM { get; set; } = 4.6f;
    [Export] public float CarWidthM { get; set; } = 1.9f;
    [Export] public Color Paint { get; set; } = new Color(0.56f, 0.59f, 0.64f, 1.0f);
    [ExportGroup("Guideline")]
    [Export] public float WheelbaseM { get; set; } = 2.9f;
    [Export] public float SteeringRatio { get; set; } = 15.0f;
    [Export] public float GuidelineLengthM { get; set; } = 2.1f;
    [Export] public Color GuidelineColor { get; set; } = new Color(0.29f, 0.655f, 0.985f, 1.0f);

    private Node3D _pivot;
    private Camera3D _camera;
    private MeshInstance3D _bowl;
    private Node3D _carRoot;
    private MeshInstance3D _carBody;
    private MarginContainer _safe;
    private Button _chassisBtn;
    private MeshInstance3D _guideline;
    private MeshInstance3D _proximity3d;

    private readonly ShaderMaterial _material = new();
    private readonly List<(StandardMaterial3D Mat, float BaseAlpha)> _bodyGhostMats = new();
    private readonly List<StandardMaterial3D> _tailLampMats = new();
    private Tween _snap;
    private bool _camerasDirty;
    private Node3D _wheelFl;
    private Node3D _wheelFr;
    private Node3D _wheelRl;
    private Node3D _wheelRr;
    private float _wheelSpinRad;
    private float _odometryScroll;
    private readonly List<StandardMaterial3D> _indicatorLMats = new();
    private readonly List<StandardMaterial3D> _indicatorRMats = new();
    private TurnIndicator _indicatorState = TurnIndicator.Off;
    private double _blinkTime;
    private bool _guideDirty;
    private readonly ImmediateMesh _guideMesh = new();
    private readonly StandardMaterial3D _guideMaterial = new();
    private bool _proxDirty;
    private readonly ImmediateMesh _proxMesh = new();
    private readonly StandardMaterial3D _proxMaterial = new();

    public override void _Ready()
    {
        _pivot = GetNode<Node3D>("%Pivot");
        _camera = GetNode<Camera3D>("%Camera");
        _bowl = GetNode<MeshInstance3D>("%Bowl");
        _carRoot = GetNode<Node3D>("%Car");
        _carBody = GetNode<MeshInstance3D>("%Body");
        _safe = GetNode<MarginContainer>("%Safe");
        _chassisBtn = GetNodeOrNull<Button>("%ChassisBtn");
        if (_chassisBtn != null)
            _chassisBtn.Pressed += OnChassisBtnPressed;
        _guideline = GetNode<MeshInstance3D>("%Guidelines3D");
        _proximity3d = GetNode<MeshInstance3D>("%Proximity3D");
        _material.Shader = Projection;
        _material.SetShaderParameter("fade_color", FadeColor);
        _material.SetShaderParameter("fade_from", BowlHeightM * 0.28f);
        _material.SetShaderParameter("fade_to", BowlHeightM * 0.88f);
        _material.SetShaderParameter("car_half", new Vector2(CarWidthM, CarLengthM) * 0.5f);
        _bowl.Mesh = BowlMeshBuilder.Build(FloorRadiusM, RimRadiusM, BowlHeightM);
        _bowl.MaterialOverride = _material;
        if (!SetupCarModel())
        {
            _carBody.Mesh = CarMeshBuilder.Build(CarLengthM, CarWidthM, Paint);
            if (_carBody.MaterialOverride is StandardMaterial3D fallbackMat)
            {
                var dup = (StandardMaterial3D)fallbackMat.Duplicate();
                _carBody.MaterialOverride = dup;
                _bodyGhostMats.Add((dup, dup.AlbedoColor.A));
            }
        }
        ApplyCameras();
        var hub = SignalHub.Instance;
        hub.Camera.FeedChanged += OnFeedChanged;
        hub.Camera.FaultChanged += OnFaultChanged;
        ApplyWheelPose();
        hub.Vehicle.SteeringAngleChanged += OnSteeringChanged;
        hub.Vehicle.GearChanged += OnGearChanged;
        hub.Vehicle.TurnIndicatorChanged += OnIndicatorChanged;
        OnIndicatorChanged(hub.Vehicle.TurnIndicator);
        _guideMaterial.ShadingMode = BaseMaterial3D.ShadingModeEnum.Unshaded;
        _guideMaterial.CullMode = BaseMaterial3D.CullModeEnum.Disabled;
        _guideMaterial.Transparency = BaseMaterial3D.TransparencyEnum.Alpha;
        _guideMaterial.DepthDrawMode = BaseMaterial3D.DepthDrawModeEnum.Disabled;
        _guideMaterial.VertexColorUseAsAlbedo = true;
        _guideMaterial.RenderPriority = 2;
        _guideMaterial.AlbedoColor = Colors.White;
        _guideline.Mesh = _guideMesh;
        BuildGuideline();
        _proxMaterial.ShadingMode = BaseMaterial3D.ShadingModeEnum.Unshaded;
        _proxMaterial.CullMode = BaseMaterial3D.CullModeEnum.Disabled;
        _proxMaterial.Transparency = BaseMaterial3D.TransparencyEnum.Alpha;
        _proxMaterial.DepthDrawMode = BaseMaterial3D.DepthDrawModeEnum.Disabled;
        _proxMaterial.VertexColorUseAsAlbedo = true;
        _proxMaterial.RenderPriority = 3;
        _proxMaterial.AlbedoColor = Colors.White;
        _proximity3d.Mesh = _proxMesh;
        hub.Sensor.UltrasonicDistanceChanged += OnUltrasonicChanged;
        BuildProximity3D();
        UpdateTailLamps();
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed += OnSettingsChanged;
        OnSettingsChanged();
        ViewState.Instance.Panel.AnglePicked += OnAnglePicked;
        VisibilityChanged += ClaimPanel;
        ClaimPanel();
        ApplyOrbit();
    }

    public override void _ExitTree()
    {
        var hub = SignalHub.Instance;
        if (hub != null)
        {
            hub.Camera.FeedChanged -= OnFeedChanged;
            hub.Camera.FaultChanged -= OnFaultChanged;
            hub.Vehicle.SteeringAngleChanged -= OnSteeringChanged;
            hub.Vehicle.GearChanged -= OnGearChanged;
            hub.Vehicle.TurnIndicatorChanged -= OnIndicatorChanged;
            hub.Sensor.UltrasonicDistanceChanged -= OnUltrasonicChanged;
        }
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed -= OnSettingsChanged;
        if (ViewState.Instance?.Panel != null)
            ViewState.Instance.Panel.AnglePicked -= OnAnglePicked;
        VisibilityChanged -= ClaimPanel;
    }

    public override void _Process(double delta)
    {
        if (_camerasDirty)
        {
            _camerasDirty = false;
            ApplyCameras();
        }
        if (_guideDirty)
        {
            _guideDirty = false;
            BuildGuideline();
        }
        if (_proxDirty)
        {
            _proxDirty = false;
            BuildProximity3D();
        }
        float speedMps = SignalHub.Instance.Vehicle.Speed / 3.6f;
        Gear g = SignalHub.Instance.Vehicle.Gear;
        float gearSign = g == Gear.Reverse ? -1.0f : (g == Gear.Park ? 0.0f : 1.0f);
        if (Mathf.Abs(speedMps * gearSign) > 0.01f)
        {
            _wheelSpinRad = Mathf.Wrap(_wheelSpinRad - (speedMps * gearSign / 0.34f) * (float)delta, -Mathf.Tau, Mathf.Tau);
            _odometryScroll = Mathf.Wrap(_odometryScroll + speedMps * gearSign * (float)delta, 0.0f, 22.0f);
            _material.SetShaderParameter("odometry_scroll", _odometryScroll);
            ApplyWheelPose();
        }
        if (_indicatorState != TurnIndicator.Off)
        {
            _blinkTime += delta;
            UpdateIndicators((_blinkTime % 0.66) < 0.36);
        }
    }

    public override void _GuiInput(InputEvent @event)
    {
        if (@event is InputEventMouseMotion motion && (motion.ButtonMask & MouseButtonMask.Left) != 0)
            OrbitBy(motion.Relative);
        else if (@event is InputEventScreenDrag drag)
            OrbitBy(drag.Relative);
        else if (@event is InputEventMagnifyGesture magnify)
        {
            DistanceM = Mathf.Clamp(DistanceM / Mathf.Max(0.1f, magnify.Factor), MinDistanceM, MaxDistanceM);
            ApplyOrbit();
        }
        else if (@event is InputEventMouseButton button && button.Pressed)
        {
            if (button.ButtonIndex == MouseButton.WheelUp)
            {
                DistanceM = Mathf.Clamp(DistanceM * 0.92f, MinDistanceM, MaxDistanceM);
                ApplyOrbit();
            }
            else if (button.ButtonIndex == MouseButton.WheelDown)
            {
                DistanceM = Mathf.Clamp(DistanceM * 1.08f, MinDistanceM, MaxDistanceM);
                ApplyOrbit();
            }
        }
    }

    private static void OnChassisBtnPressed()
    {
        ViewSettings settings = ViewState.Instance?.Settings;
        if (settings == null) return;
        settings.TransparentChassis = !settings.TransparentChassis;
        settings.Save();
    }

    private void OrbitBy(Vector2 relative)
    {
        _snap?.Kill();
        YawDeg = Mathf.Wrap(YawDeg - relative.X * 0.3f, -180.0f, 180.0f);
        ElevationDeg = Mathf.Clamp(ElevationDeg + relative.Y * 0.2f, 12.0f, 85.0f);
        ViewState.Instance.Panel.Angle = -1;
        ApplyOrbit();
    }

    private void ClaimPanel()
    {
        if (IsVisibleInTree())
            ViewState.Instance.Panel.Buttons = PanelState.ButtonMode.Angles;
    }

    /// <summary>Called by the shell with the room its floating dock takes from each edge of this view, in pixels.</summary>
    public void SetSafeMargins(int left, int top, int right, int bottom)
    {
        _safe.AddThemeConstantOverride("margin_left", left);
        _safe.AddThemeConstantOverride("margin_top", top);
        _safe.AddThemeConstantOverride("margin_right", right);
        _safe.AddThemeConstantOverride("margin_bottom", bottom);
    }

    private void OnAnglePicked(int index)
    {
        _snap?.Kill();
        float turn = Mathf.Wrap(180.0f - index * 360.0f / PanelState.AngleCount - YawDeg, -180.0f, 180.0f);
        _snap = CreateTween().SetParallel().SetTrans(Tween.TransitionType.Cubic).SetEase(Tween.EaseType.Out);
        _snap.TweenMethod(Callable.From<float>(SetYaw), YawDeg, YawDeg + turn, SnapSeconds);
        _snap.TweenMethod(Callable.From<float>(SetElevation), ElevationDeg, AngleElevationDeg, SnapSeconds);
    }

    private void SetYaw(float value)
    {
        YawDeg = Mathf.Wrap(value, -180.0f, 180.0f);
        ApplyOrbit();
    }

    private void SetElevation(float value)
    {
        ElevationDeg = value;
        ApplyOrbit();
    }

    public void ApplyOrbit()
    {
        _pivot.RotationDegrees = new Vector3(-ElevationDeg, YawDeg, 0.0f);
        _camera.Position = new Vector3(0.0f, 0.0f, DistanceM);
    }

    private void OnFeedChanged(Cam _index, Texture2D _value) => _camerasDirty = true;
    private void OnFaultChanged(Cam _index, bool _value) { _camerasDirty = true; _proxDirty = true; }
    private void OnUltrasonicChanged(int _index, float _value) => _proxDirty = true;

    private void ApplyCameras()
    {
        var origins = new Vector3[CameraSignals.CamCount];
        var rights = new Vector3[CameraSignals.CamCount];
        var ups = new Vector3[CameraSignals.CamCount];
        var forwards = new Vector3[CameraSignals.CamCount];
        var lenses = new Vector2[CameraSignals.CamCount];
        var distortions = new float[CameraSignals.CamCount];
        var k2s = new float[CameraSignals.CamCount];
        var live = new float[CameraSignals.CamCount];
        var camera = SignalHub.Instance.Camera;
        for (int i = 0; i < CameraSignals.CamCount; i++)
        {
            Cam cam = (Cam)i;
            Transform3D mount = CameraRig.Mount(cam, CarLengthM, CarWidthM);
            Texture2D feed = camera.GetFeed(cam);
            float tanX = Mathf.Tan(Mathf.DegToRad(Mathf.Clamp(CameraRig.FovDeg(cam), 40.0f, 175.0f) * 0.5f));
            float aspect = 1.7778f;
            if (feed != null && feed.GetHeight() > 0)
                aspect = (float)feed.GetWidth() / feed.GetHeight();
            origins[i] = mount.Origin;
            rights[i] = mount.Basis.X;
            ups[i] = mount.Basis.Y;
            forwards[i] = -mount.Basis.Z;
            lenses[i] = new Vector2(tanX, tanX / aspect);
            distortions[i] = CameraRig.Distortion(cam);
            k2s[i] = CameraRig.K2(cam);
            live[i] = feed == null || camera.GetFault(cam) ? 0.0f : 1.0f;
            _material.SetShaderParameter(Feeds[i], feed);
        }
        _material.SetShaderParameter("cam_origin", origins);
        _material.SetShaderParameter("cam_right", rights);
        _material.SetShaderParameter("cam_up", ups);
        _material.SetShaderParameter("cam_forward", forwards);
        _material.SetShaderParameter("cam_lens", lenses);
        _material.SetShaderParameter("cam_distortion", distortions);
        _material.SetShaderParameter("cam_k2", k2s);
        _material.SetShaderParameter("cam_live", live);
    }

    private void OnSettingsChanged()
    {
        ViewSettings settings = ViewState.Instance?.Settings;
        if (settings == null) return;
        _material.SetShaderParameter("brightness", settings.CameraBrightness);
        _guideline.Visible = settings.Guidelines3d;
        ApplyTransparentChassis(settings.TransparentChassis);
    }

    public void ApplyTransparentChassis(bool transparent)
    {
        _material.SetShaderParameter("transparent_chassis", transparent ? 1.0f : 0.0f);
        if (_chassisBtn != null)
            _chassisBtn.Text = transparent ? "CHASSIS  ·  CLEAR VIEW" : "CHASSIS  ·  SOLID";
        foreach (var entry in _bodyGhostMats)
        {
            StandardMaterial3D mat = entry.Mat;
            float baseA = entry.BaseAlpha;
            mat.Transparency = (transparent || baseA < 0.99f)
                ? BaseMaterial3D.TransparencyEnum.Alpha
                : BaseMaterial3D.TransparencyEnum.Disabled;
            Color c = mat.AlbedoColor;
            mat.AlbedoColor = new Color(c.R, c.G, c.B, transparent ? Mathf.Min(baseA, 0.24f) : baseA);
        }
    }

    private void ApplyWheelPose()
    {
        float steerRad = Mathf.DegToRad(Mathf.Clamp(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio, -34.0f, 34.0f));
        if (_wheelFl != null) _wheelFl.Rotation = new Vector3(_wheelSpinRad, steerRad, _wheelFl.Rotation.Z);
        if (_wheelFr != null) _wheelFr.Rotation = new Vector3(_wheelSpinRad, steerRad, _wheelFr.Rotation.Z);
        if (_wheelRl != null) _wheelRl.Rotation = new Vector3(_wheelSpinRad, 0.0f, _wheelRl.Rotation.Z);
        if (_wheelRr != null) _wheelRr.Rotation = new Vector3(_wheelSpinRad, 0.0f, _wheelRr.Rotation.Z);
    }

    private void OnSteeringChanged(float _value)
    {
        _guideDirty = true;
        ApplyWheelPose();
    }

    private void OnGearChanged(Gear _value)
    {
        _guideDirty = true;
        UpdateTailLamps();
    }

    private void UpdateTailLamps()
    {
        bool reversing = SignalHub.Instance.Vehicle.Gear == Gear.Reverse;
        bool braking = SignalHub.Instance.Vehicle.Speed < 1.5f;
        foreach (StandardMaterial3D mat in _tailLampMats)
        {
            mat.Emission = reversing ? new Color(1.0f, 0.36f, 0.32f) : new Color(0.98f, 0.08f, 0.10f);
            mat.EmissionEnergyMultiplier = reversing ? 2.85f : (braking ? 2.35f : 1.55f);
        }
    }

    private void OnIndicatorChanged(TurnIndicator value)
    {
        _indicatorState = value;
        _blinkTime = 0.0;
        UpdateIndicators(_indicatorState != TurnIndicator.Off);
    }

    public void UpdateIndicators(bool lit)
    {
        bool leftOn = lit && _indicatorState == TurnIndicator.Left;
        bool rightOn = lit && _indicatorState == TurnIndicator.Right;
        foreach (StandardMaterial3D mat in _indicatorLMats)
        {
            mat.EmissionEnabled = leftOn;
            mat.Emission = new Color(1.0f, 0.56f, 0.04f);
            mat.EmissionEnergyMultiplier = leftOn ? 3.2f : 0.0f;
            mat.AlbedoColor = leftOn ? new Color(1.0f, 0.62f, 0.12f) : new Color(0.28f, 0.14f, 0.04f);
        }
        foreach (StandardMaterial3D mat in _indicatorRMats)
        {
            mat.EmissionEnabled = rightOn;
            mat.Emission = new Color(1.0f, 0.56f, 0.04f);
            mat.EmissionEnergyMultiplier = rightOn ? 3.2f : 0.0f;
            mat.AlbedoColor = rightOn ? new Color(1.0f, 0.62f, 0.12f) : new Color(0.28f, 0.14f, 0.04f);
        }
    }

    /// <summary>
    /// Builds 3D curved translucent ultrasonic PDC vertical light-curtains around front/rear bumpers
    /// and 3D open-door swing clearance wedges on the surround bowl floor.
    /// </summary>
    private void BuildProximity3D()
    {
        _proxMesh.ClearSurfaces();
        bool hasGeom = false;
        float halfW = CarWidthM * 0.5f;
        float halfL = CarLengthM * 0.5f;
        void EnsureBegun()
        {
            if (!hasGeom)
            {
                _proxMesh.SurfaceBegin(Mesh.PrimitiveType.Triangles, _proxMaterial);
                hasGeom = true;
            }
        }
        const float arcHalf = 1.05f;
        float[] facings = { -Mathf.Pi * 0.5f, Mathf.Pi * 0.5f };
        int perBumper = SensorSignals.UltrasonicDistanceCount / 2;
        float slice = arcHalf * 2.0f / perBumper;
        for (int side = 0; side < 2; side++)
        {
            if (SignalHub.Instance.Camera.GetFault(side == 0 ? Cam.Front : Cam.Rear)) continue;
            float turn = side == 0 ? 1.0f : -1.0f;
            for (int slot = 0; slot < perBumper; slot++)
            {
                float dist = SignalHub.Instance.Sensor.GetUltrasonicDistance(side * perBumper + slot);
                if (dist > 1.50f) continue;
                EnsureBegun();
                Color baseCol = dist < 0.45f
                    ? new Color(1.0f, 0.24f, 0.28f)
                    : (dist < 0.90f ? new Color(0.98f, 0.74f, 0.24f) : new Color(0.24f, 0.90f, 0.62f));
                float clampedD = Mathf.Clamp(dist, 0.16f, 1.50f);
                float curtainH = Mathf.Lerp(0.44f, 0.22f, Mathf.Clamp((clampedD - 0.16f) / 1.34f, 0.0f, 1.0f));
                float gap = 0.025f * turn;
                float aStart = facings[side] + (slot * slice - arcHalf) * turn + gap;
                float aEnd = aStart + slice * turn - gap * 2.0f;
                const int segs = 7;
                var btm = new Vector3[segs + 1];
                var top = new Vector3[segs + 1];
                for (int s = 0; s <= segs; s++)
                {
                    float ang = Mathf.Lerp(aStart, aEnd, (float)s / segs);
                    var dir = new Vector2(Mathf.Cos(ang), Mathf.Sin(ang));
                    float nx = Mathf.Max(0.0001f, Mathf.Abs(dir.X) / (halfW * 1.05f));
                    float nz = Mathf.Max(0.0001f, Mathf.Abs(dir.Y) / (halfL * 1.03f));
                    float bodyR = 1.0f / Mathf.Pow(Mathf.Pow(nx, 3.6f) + Mathf.Pow(nz, 3.6f), 1.0f / 3.6f);
                    Vector2 xz = dir * (bodyR + clampedD);
                    btm[s] = new Vector3(xz.X, 0.022f, xz.Y);
                    top[s] = new Vector3(xz.X, 0.022f + curtainH, xz.Y);
                }
                var cBtm = new Color(baseCol.R, baseCol.G, baseCol.B, 0.46f);
                var cTop = new Color(baseCol.R, baseCol.G, baseCol.B, 0.0f);
                Color core = baseCol.Lerp(Colors.White, 0.68f);
                for (int s = 0; s < segs; s++)
                {
                    AddQuadTo(_proxMesh, btm[s], btm[s + 1], top[s + 1], top[s], cBtm, cBtm, cTop, cTop);
                    AddStripTo(_proxMesh, btm[s], btm[s + 1], 0.14f, new Color(baseCol.R, baseCol.G, baseCol.B, 0.24f));
                    AddStripTo(_proxMesh, btm[s] + new Vector3(0, 0.002f, 0), btm[s + 1] + new Vector3(0, 0.002f, 0), 0.055f, new Color(baseCol.R, baseCol.G, baseCol.B, 0.92f));
                    AddStripTo(_proxMesh, btm[s] + new Vector3(0, 0.004f, 0), btm[s + 1] + new Vector3(0, 0.004f, 0), 0.020f, new Color(core.R, core.G, core.B, 0.92f));
                }
            }
        }
        if (hasGeom)
            _proxMesh.SurfaceEnd();
    }

    /// <summary>
    /// Draws luxury luminous triple-pass glass rails (asphalt shadow, colored bloom, jewel body,
    /// specular core spine) and a gradient Ackermann steering trajectory ribbon on the 3D bowl floor.
    /// </summary>
    private void BuildGuideline()
    {
        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);
        float direction = SignalHub.Instance.Vehicle.Gear == Gear.Reverse ? 1.0f : -1.0f;
        float half = CarWidthM * 0.5f;
        float dynHalf = Mathf.Max(0.35f, half - 0.075f);
        float bumper = CarLengthM * 0.5f + 0.09f;
        float maxFlat = Mathf.Max(0.8f, FloorRadiusM - bumper - 0.12f);
        float reach = Mathf.Min(GuidelineLengthM, maxFlat);
        const float yStatic = 0.030f;
        const float yDyn = 0.042f;
        const int steps = 32;
        _guideMesh.ClearSurfaces();
        _guideMesh.SurfaceBegin(Mesh.PrimitiveType.Triangles, _guideMaterial);
        float d1 = reach * 0.34f;
        float d2 = reach * 0.67f;
        float d3 = reach;
        (float From, float To, Color Color)[] bands =
        {
            (0.0f, d1, new Color(0.98f, 0.28f, 0.30f, 0.95f)),
            (d1, d2, new Color(0.96f, 0.75f, 0.26f, 0.95f)),
            (d2, d3, new Color(0.22f, 0.88f, 0.58f, 0.95f)),
        };
        foreach (var band in bands)
        {
            float aZ = direction * (bumper + band.From);
            float bZ = direction * (bumper + band.To);
            AddLuxuryRail3D(new Vector3(-half, yStatic, aZ), new Vector3(-half, yStatic, bZ), 0.082f, band.Color);
            AddLuxuryRail3D(new Vector3(half, yStatic, aZ), new Vector3(half, yStatic, bZ), 0.082f, band.Color);
            AddDashedRung(new Vector3(-half, yStatic, bZ), new Vector3(half, yStatic, bZ), 0.038f, new Color(0.94f, 0.97f, 1.0f, 0.74f));
        }
        var leftPts = new Vector3[steps + 1];
        var rightPts = new Vector3[steps + 1];
        var centerPts = new Vector3[steps + 1];
        for (int step = 0; step <= steps; step++)
        {
            float dist = reach * step / steps;
            Vector2 pl = PathPoint(wheelAngle, -dynHalf, dist);
            Vector2 pr = PathPoint(wheelAngle, dynHalf, dist);
            Vector2 pc = PathPoint(wheelAngle, 0.0f, dist);
            leftPts[step] = new Vector3(pl.X, yDyn, direction * (bumper + pl.Y));
            rightPts[step] = new Vector3(pr.X, yDyn, direction * (bumper + pr.Y));
            centerPts[step] = new Vector3(pc.X, yDyn + 0.002f, direction * (bumper + pc.Y));
        }
        for (int step = 0; step < steps; step++)
        {
            float t0 = (float)step / steps;
            float t1 = (float)(step + 1) / steps;
            var c0 = new Color(GuidelineColor.R, GuidelineColor.G, GuidelineColor.B, Mathf.Lerp(0.28f, 0.04f, t0));
            var c1 = new Color(GuidelineColor.R, GuidelineColor.G, GuidelineColor.B, Mathf.Lerp(0.28f, 0.04f, t1));
            AddQuadTo(_guideMesh, leftPts[step], rightPts[step], rightPts[step + 1], leftPts[step + 1], c0, c0, c1, c1);
            if (step % 4 == 1)
                AddStripTo(_guideMesh, centerPts[step], centerPts[step + 1], 0.028f, new Color(0.84f, 0.94f, 1.0f, Mathf.Lerp(0.55f, 0.14f, t0)));
        }
        for (int step = 0; step < steps; step++)
        {
            float fade = Mathf.Lerp(1.0f, 0.42f, (float)step / steps);
            var dynCol = new Color(GuidelineColor.R, GuidelineColor.G, GuidelineColor.B, 0.96f * fade);
            AddLuxuryRail3D(leftPts[step], leftPts[step + 1], 0.072f, dynCol);
            AddLuxuryRail3D(rightPts[step], rightPts[step + 1], 0.072f, dynCol);
        }
        AddLuxuryRail3D(leftPts[steps], rightPts[steps], 0.056f, new Color(GuidelineColor.R, GuidelineColor.G, GuidelineColor.B, 0.65f));
        _guideMesh.SurfaceEnd();
    }

    private void AddLuxuryRail3D(Vector3 from, Vector3 to, float width, Color col)
    {
        var liftShadow = new Vector3(0.0f, -0.002f, 0.0f);
        var liftCore = new Vector3(0.0f, 0.002f, 0.0f);
        AddStripTo(_guideMesh, from + liftShadow, to + liftShadow, width * 2.15f, new Color(0.01f, 0.015f, 0.025f, 0.34f * col.A));
        AddStripTo(_guideMesh, from, to, width * 1.85f, new Color(col.R, col.G, col.B, 0.22f * col.A));
        AddStripTo(_guideMesh, from, to, width, col);
        Color core = col.Lerp(Colors.White, 0.68f);
        AddStripTo(_guideMesh, from + liftCore, to + liftCore, width * 0.30f, new Color(core.R, core.G, core.B, 0.88f * col.A));
    }

    private Vector2 PathPoint(float wheelAngle, float offset, float travelled)
    {
        if (Mathf.Abs(wheelAngle) < 0.004f) return new Vector2(offset, travelled);
        float radius = WheelbaseM / Mathf.Tan(wheelAngle);
        float swept = travelled / radius;
        return new Vector2(-radius + (radius + offset) * Mathf.Cos(swept), (radius + offset) * Mathf.Sin(swept));
    }

    private void AddDashedRung(Vector3 a, Vector3 b, float width, Color col)
    {
        const int dashes = 7;
        for (int i = 0; i < dashes; i++)
        {
            float t0 = (float)i / dashes;
            float t1 = (i + 0.56f) / dashes;
            Vector3 p0 = a.Lerp(b, t0);
            Vector3 p1 = a.Lerp(b, t1);
            AddStripTo(_guideMesh, p0 + new Vector3(0.0f, -0.002f, 0.0f), p1 + new Vector3(0.0f, -0.002f, 0.0f), width * 1.6f, new Color(0.01f, 0.015f, 0.025f, 0.30f));
            AddStripTo(_guideMesh, p0, p1, width, col);
        }
    }

    private static void AddStripTo(ImmediateMesh mesh, Vector3 from, Vector3 to, float width, Color col)
    {
        Vector3 delta = to - from;
        var across = new Vector3(-delta.Z, 0.0f, delta.X);
        if (across.LengthSquared() < 0.000001f) return;
        across = across.Normalized() * width * 0.5f;
        AddQuadTo(mesh, from - across, from + across, to + across, to - across, col, col, col, col);
    }

    private static void AddQuadTo(ImmediateMesh mesh, Vector3 a, Vector3 b, Vector3 c, Vector3 d, Color ca, Color cb, Color cc, Color cd)
    {
        mesh.SurfaceSetColor(ca);
        mesh.SurfaceAddVertex(a);
        mesh.SurfaceSetColor(cb);
        mesh.SurfaceAddVertex(b);
        mesh.SurfaceSetColor(cc);
        mesh.SurfaceAddVertex(c);
        mesh.SurfaceSetColor(ca);
        mesh.SurfaceAddVertex(a);
        mesh.SurfaceSetColor(cc);
        mesh.SurfaceAddVertex(c);
        mesh.SurfaceSetColor(cd);
        mesh.SurfaceAddVertex(d);
    }

    /// <summary>
    /// Loads the standardized vehicle GLB (Y-up, -Z forward), upgrades PBR materials for
    /// sculpted luxury liquid-titanium clearcoat reflections, and fits to CarLengthM.
    /// </summary>
    private bool SetupCarModel()
    {
        Node3D model = null;
        if (ResourceLoader.Exists(CarGlbPath))
        {
            if (GD.Load<PackedScene>(CarGlbPath) is PackedScene packed)
                model = packed.Instantiate() as Node3D;
        }
        if (model == null)
        {
            string absPath = ProjectSettings.GlobalizePath(CarGlbPath);
            if (FileAccess.FileExists(absPath))
            {
                var doc = new GltfDocument();
                var state = new GltfState();
                if (doc.AppendFromFile(absPath, state) == Error.Ok)
                    model = doc.GenerateScene(state) as Node3D;
            }
        }
        if (model == null) return false;
        ConvertImporters(model);
        foreach (Node child in _carRoot.GetChildren())
        {
            if (child is Node3D n3d) n3d.Visible = false;
        }
        var holder = new Node3D { Name = "CarModel" };
        holder.AddChild(model);
        _carRoot.AddChild(holder);
        TuneCarModel(model);
        Aabb bounds = MergedAabb(model, Transform3D.Identity);
        if (bounds.Size.Z > 0.01f)
        {
            float s = CarLengthM / bounds.Size.Z;
            holder.Scale = new Vector3(s, s, s);
            Vector3 center = bounds.Position + bounds.Size * 0.5f;
            holder.Position = new Vector3(-center.X * s, -bounds.Position.Y * s, -center.Z * s);
        }
        return true;
    }

    private static void ConvertImporters(Node node)
    {
        foreach (Node child in node.GetChildren())
        {
            if (child.GetClass() == "ImporterMeshInstance3D")
            {
                StringName savedName = child.Name;
                Transform3D savedXform = ((Node3D)child).Transform;
                Variant impMeshVar = child.Get("mesh");
                node.RemoveChild(child);
                child.QueueFree();
                var realMi = new MeshInstance3D { Name = savedName, Transform = savedXform };
                if (impMeshVar.Obj is GodotObject impMesh && impMesh.HasMethod("get_mesh"))
                    realMi.Mesh = impMesh.Call("get_mesh").As<Mesh>();
                node.AddChild(realMi);
            }
            else
            {
                ConvertImporters(child);
            }
        }
    }

    private void TuneCarModel(Node node)
    {
        string nodeName = node.Name.ToString().ToLowerInvariant();
        if (node is Node3D n3d)
        {
            if (nodeName == "wheel_fl") _wheelFl = n3d;
            else if (nodeName == "wheel_fr") _wheelFr = n3d;
            else if (nodeName == "wheel_rl") _wheelRl = n3d;
            else if (nodeName == "wheel_rr") _wheelRr = n3d;
        }
        if (node is MeshInstance3D mi && mi.Mesh != null)
        {
            for (int i = 0; i < mi.Mesh.GetSurfaceCount(); i++)
            {
                if (mi.Mesh.SurfaceGetMaterial(i) is StandardMaterial3D orig)
                {
                    var mat = (StandardMaterial3D)orig.Duplicate();
                    string lower = orig.ResourceName.ToLowerInvariant();
                    bool ghostable = true;
                    if (lower.Contains("paint"))
                    {
                        mat.AlbedoColor = new Color(0.56f, 0.59f, 0.65f, 1.0f);
                        mat.Metallic = 0.82f;
                        mat.MetallicSpecular = 0.88f;
                        mat.Roughness = 0.19f;
                        mat.ClearcoatEnabled = true;
                        mat.Clearcoat = 1.0f;
                        mat.ClearcoatRoughness = 0.05f;
                        mat.RimEnabled = true;
                        mat.Rim = 0.32f;
                        mat.RimTint = 0.25f;
                    }
                    else if (lower.Contains("window") || lower.Contains("glass"))
                    {
                        mat.AlbedoColor = new Color(0.018f, 0.026f, 0.042f, 0.93f);
                        mat.Metallic = 0.48f;
                        mat.MetallicSpecular = 0.95f;
                        mat.Roughness = 0.04f;
                        mat.ClearcoatEnabled = true;
                        mat.Clearcoat = 1.0f;
                        mat.ClearcoatRoughness = 0.02f;
                        mat.Transparency = BaseMaterial3D.TransparencyEnum.Alpha;
                    }
                    else if (lower.Contains("tire"))
                    {
                        ghostable = false;
                        mat.AlbedoColor = new Color(0.042f, 0.046f, 0.054f, 1.0f);
                        mat.Metallic = 0.05f;
                        mat.Roughness = 0.84f;
                    }
                    else if (lower.Contains("rim") || lower.Contains("ln7"))
                    {
                        ghostable = false;
                        mat.AlbedoColor = lower.Contains("sub01") ? new Color(0.11f, 0.12f, 0.15f, 1.0f) : new Color(0.58f, 0.61f, 0.66f, 1.0f);
                        mat.Metallic = 0.92f;
                        mat.MetallicSpecular = 0.90f;
                        mat.Roughness = 0.18f;
                    }
                    else if (lower.Contains("head_lamp"))
                    {
                        ghostable = false;
                        mat.AlbedoColor = new Color(0.95f, 0.98f, 1.0f, 1.0f);
                        mat.Roughness = 0.08f;
                        mat.EmissionEnabled = true;
                        mat.Emission = new Color(0.88f, 0.95f, 1.0f);
                        mat.EmissionEnergyMultiplier = 1.65f;
                    }
                    else if (lower.Contains("tail_lamp"))
                    {
                        ghostable = false;
                        mat.AlbedoColor = new Color(0.72f, 0.04f, 0.06f, 1.0f);
                        mat.Roughness = 0.08f;
                        mat.EmissionEnabled = true;
                        mat.Emission = new Color(0.98f, 0.08f, 0.10f);
                        mat.EmissionEnergyMultiplier = 1.55f;
                        _tailLampMats.Add(mat);
                    }
                    else if (lower.Contains("indicator_l"))
                    {
                        ghostable = false;
                        mat.AlbedoColor = new Color(0.24f, 0.12f, 0.03f, 1.0f);
                        mat.Roughness = 0.14f;
                        mat.EmissionEnabled = false;
                        _indicatorLMats.Add(mat);
                    }
                    else if (lower.Contains("indicator_r"))
                    {
                        ghostable = false;
                        mat.AlbedoColor = new Color(0.24f, 0.12f, 0.03f, 1.0f);
                        mat.Roughness = 0.14f;
                        mat.EmissionEnabled = false;
                        _indicatorRMats.Add(mat);
                    }
                    else if (lower.Contains("cockpit") || lower.Contains("hood") || lower.Contains("door"))
                    {
                        mat.Roughness = Mathf.Max(mat.Roughness, 0.40f);
                        if (mat.AlbedoColor.V > 0.62f)
                            mat.AlbedoColor = mat.AlbedoColor.Darkened(0.32f);
                    }
                    else if (mat.AlbedoColor.V > 0.78f)
                    {
                        mat.AlbedoColor = mat.AlbedoColor.Darkened(0.28f);
                        mat.Metallic = Mathf.Max(mat.Metallic, 0.45f);
                    }
                    if (ghostable)
                        _bodyGhostMats.Add((mat, mat.AlbedoColor.A));
                    mi.SetSurfaceOverrideMaterial(i, mat);
                }
            }
        }
        foreach (Node child in node.GetChildren())
            TuneCarModel(child);
    }

    private static Aabb MergedAabb(Node node, Transform3D parentXform)
    {
        Transform3D localXform = node is Node3D n3d ? parentXform * n3d.Transform : parentXform;
        bool hasBox = false;
        var total = new Aabb();
        if (node is MeshInstance3D mi && mi.Mesh != null)
        {
            Aabb box = mi.Mesh.GetAabb();
            for (int cornerIdx = 0; cornerIdx < 8; cornerIdx++)
            {
                Vector3 pt = localXform * box.GetEndpoint(cornerIdx);
                total = hasBox ? total.Expand(pt) : new Aabb(pt, Vector3.Zero);
                hasBox = true;
            }
        }
        foreach (Node child in node.GetChildren())
        {
            Aabb childBox = MergedAabb(child, localXform);
            if (childBox.Size != Vector3.Zero)
            {
                total = hasBox ? total.Merge(childBox) : childBox;
                hasBox = true;
            }
        }
        return total;
    }
}
