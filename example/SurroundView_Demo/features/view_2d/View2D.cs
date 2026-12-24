using Godot;

/// <summary>
/// 2D view: the selected camera in a clean full-bleed viewport (1176 x 688 reference)
/// with GPU Kannala-Brandt dewarp, 180-deg cylindrical panorama, and Curb Dual-Wheel Split View.
/// </summary>
public partial class View2D : Control
{
    [Export] public Cam DefaultCamera { get; set; } = Cam.Front;
    [Export] public Vector2I ViewSize { get; set; } = new(1176, 688);

    private MarginContainer _safe;
    private CameraView _cameraView;
    private Button _opticsBtn;
    private GuidelineOverlay _guidelines;
    private Control _nearestPill;
    private Label _nearest;

    public override void _Ready()
    {
        _safe = GetNode<MarginContainer>("%Safe");
        _cameraView = GetNode<CameraView>("%CameraView");
        _opticsBtn = GetNodeOrNull<Button>("%OpticsModeBtn");
        if (_opticsBtn != null)
            _opticsBtn.Pressed += OnOpticsModePressed;
        _guidelines = GetNode<GuidelineOverlay>("%Guidelines");
        _nearestPill = GetNode<Control>("%NearestPill");
        _nearest = GetNode<Label>("%Nearest");
        ViewState.Instance.Panel.CameraChanged += OnPanelCameraChanged;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed += RefreshOpticsUi;
        VisibilityChanged += ClaimPanel;
        SelectCamera(SignalHub.Instance.Vehicle.Gear == Gear.Reverse ? Cam.Rear : DefaultCamera);
        RefreshOpticsUi();
        ClaimPanel();
        SignalHub.Instance.Vehicle.GearChanged += OnGearChanged;
        SignalHub.Instance.Camera.FaultChanged += OnCameraFaultChanged;
        SignalHub.Instance.Sensor.UltrasonicDistanceChanged += OnDistanceChanged;
        RefreshNearest();
    }

    public override void _ExitTree()
    {
        if (ViewState.Instance?.Panel != null)
            ViewState.Instance.Panel.CameraChanged -= OnPanelCameraChanged;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed -= RefreshOpticsUi;
        VisibilityChanged -= ClaimPanel;
        if (SignalHub.Instance != null)
        {
            SignalHub.Instance.Vehicle.GearChanged -= OnGearChanged;
            SignalHub.Instance.Camera.FaultChanged -= OnCameraFaultChanged;
            SignalHub.Instance.Sensor.UltrasonicDistanceChanged -= OnDistanceChanged;
        }
    }

    /// <summary>Shows this camera in the view and marks it on the vehicle panel.</summary>
    public void SelectCamera(Cam cam)
    {
        _cameraView.Cam = cam;
        _guidelines.ActiveCam = cam;
        RefreshGuidelinesVisibility();
        ViewState.Instance.Panel.Camera = (int)cam;
    }

    private static void OnOpticsModePressed()
    {
        ViewSettings settings = ViewState.Instance?.Settings;
        if (settings == null) return;
        settings.OpticsMode = (settings.OpticsMode + 1) % 3;
        settings.Save();
    }

    private void RefreshOpticsUi()
    {
        int mode = ViewState.Instance?.Settings?.OpticsMode ?? 0;
        if (_opticsBtn != null)
        {
            _opticsBtn.Text = mode switch
            {
                1 => "OPTICS  ·  180° PANO",
                2 => "OPTICS  ·  CURB WHEELS",
                _ => "OPTICS  ·  NORMAL",
            };
        }
        RefreshGuidelinesVisibility();
    }

    private void OnCameraFaultChanged(Cam index, bool _faulted)
    {
        if (index == _cameraView.Cam) RefreshGuidelinesVisibility();
    }

    private void RefreshGuidelinesVisibility()
    {
        if (_guidelines == null) return;
        int mode = ViewState.Instance?.Settings?.OpticsMode ?? 0;
        Cam cam = _cameraView.Cam;
        _guidelines.Visible = mode != 2 && (cam == Cam.Front || cam == Cam.Rear) && !SignalHub.Instance.Camera.GetFault(cam);
    }

    /// <summary>Asks the shared vehicle panel for the four camera buttons while this view is in front.</summary>
    private void ClaimPanel()
    {
        if (IsVisibleInTree())
            ViewState.Instance.Panel.Buttons = PanelState.ButtonMode.Cameras;
    }

    /// <summary>Called by the shell with the room its floating dock takes from each edge of this view, in pixels.</summary>
    public void SetSafeMargins(int left, int top, int right, int bottom)
    {
        _safe.AddThemeConstantOverride("margin_left", left);
        _safe.AddThemeConstantOverride("margin_top", top);
        _safe.AddThemeConstantOverride("margin_right", right);
        _safe.AddThemeConstantOverride("margin_bottom", bottom);
    }

    private void OnPanelCameraChanged(int value)
    {
        if (value != (int)_cameraView.Cam) SelectCamera((Cam)value);
    }

    /// <summary>Reverse gear brings up the rear camera; leaving reverse returns to the front.</summary>
    private void OnGearChanged(Gear value) => SelectCamera(value == Gear.Reverse ? Cam.Rear : Cam.Front);

    private void OnDistanceChanged(int _index, float _value) => RefreshNearest();

    private void RefreshNearest()
    {
        float nearest = Mathf.Inf;
        for (int index = 0; index < SensorSignals.UltrasonicDistanceCount; index++)
            nearest = Mathf.Min(nearest, SignalHub.Instance.Sensor.GetUltrasonicDistance(index));
        _nearestPill.Visible = nearest <= 1.5f;
        _nearest.Text = $"OBSTACLE  {nearest:0.0} M";
    }
}
