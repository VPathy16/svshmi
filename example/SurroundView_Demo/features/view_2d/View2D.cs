using Godot;

/// <summary>
/// 2D view: the selected camera in a clean full-bleed viewport (1176 x 688 reference)
/// with GPU Kannala-Brandt dewarp, 180-deg panorama, Curb Dual-Wheel Split, Trailer Hitch Zoom, and MOD alerts.
/// </summary>
public partial class View2D : Control
{
    [Export] public Cam DefaultCamera { get; set; } = Cam.Front;
    [Export] public Vector2I ViewSize { get; set; } = new(1176, 688);

    private MarginContainer _safe;
    private CameraView _cameraView;
    private Button _opticsBtn;
    private Control _assistOverlay;
    private StyleBoxFlat _modBadgeBox;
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
        _assistOverlay = GetNodeOrNull<Control>("%AssistOverlay");
        _modBadgeBox = new StyleBoxFlat
        {
            BgColor = new Color(0.06f, 0.045f, 0.015f, 0.88f),
            BorderColor = new Color(1.0f, 0.74f, 0.18f, 0.82f),
        };
        _modBadgeBox.SetBorderWidthAll(1);
        _modBadgeBox.SetCornerRadiusAll(7);
        if (_assistOverlay != null)
        {
            _assistOverlay.Draw += OnAssistOverlayDraw;
            _assistOverlay.Resized += _assistOverlay.QueueRedraw;
        }
        _guidelines = GetNode<GuidelineOverlay>("%Guidelines");
        _nearestPill = GetNode<Control>("%NearestPill");
        _nearest = GetNode<Label>("%Nearest");
        ViewState.Instance.Panel.CameraChanged += OnPanelCameraChanged;
        ParkAssistState.Changed += RefreshAssistOverlay;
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
        if (_assistOverlay != null)
        {
            _assistOverlay.Draw -= OnAssistOverlayDraw;
            _assistOverlay.Resized -= _assistOverlay.QueueRedraw;
        }
        ParkAssistState.Changed -= RefreshAssistOverlay;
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
        RefreshAssistOverlay();
        ViewState.Instance.Panel.Camera = (int)cam;
    }

    private static void OnOpticsModePressed()
    {
        ViewSettings settings = ViewState.Instance?.Settings;
        if (settings == null) return;
        settings.OpticsMode = (settings.OpticsMode + 1) % 4;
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
                3 => "OPTICS  ·  HITCH ZOOM",
                _ => "OPTICS  ·  NORMAL",
            };
        }
        RefreshGuidelinesVisibility();
        RefreshAssistOverlay();
    }

    private void OnCameraFaultChanged(Cam index, bool _faulted)
    {
        if (index == _cameraView.Cam) RefreshGuidelinesVisibility();
        if (index == _cameraView.Cam) RefreshAssistOverlay();
    }

    private void RefreshGuidelinesVisibility()
    {
        if (_guidelines == null) return;
        int mode = ViewState.Instance?.Settings?.OpticsMode ?? 0;
        Cam cam = _cameraView.Cam;
        _guidelines.Visible = mode != 2 && mode != 3 && (cam == Cam.Front || cam == Cam.Rear) && !SignalHub.Instance.Camera.GetFault(cam);
    }

    private void RefreshAssistOverlay()
    {
        _assistOverlay?.QueueRedraw();
    }

    private void OnAssistOverlayDraw()
    {
        if (_assistOverlay == null) return;
        int mode = ViewState.Instance?.Settings?.OpticsMode ?? 0;
        bool modOn = ViewState.Instance?.Settings?.ModAlerts ?? true;
        if (!modOn || mode >= 2) return;
        Cam cam = _cameraView.Cam;
        if (SignalHub.Instance.Camera.GetFault(cam)) return;
        ModDetection mod = ParkAssistState.CurrentMod;
        if (!mod.Active || mod.Camera != cam) return;

        Vector2 sz = _assistOverlay.Size;
        var box = new Rect2(mod.UvRect.Position * sz, mod.UvRect.Size * sz);
        Color amber = new(1.0f, 0.74f, 0.16f, 0.96f);
        _assistOverlay.DrawRect(box, new Color(1.0f, 0.68f, 0.12f, 0.11f));

        float leg = Mathf.Clamp(Mathf.Min(box.Size.X, box.Size.Y) * 0.24f, 12.0f, 28.0f);
        Vector2 tl = box.Position;
        Vector2 tr = new(box.End.X, box.Position.Y);
        Vector2 br = box.End;
        Vector2 bl = new(box.Position.X, box.End.Y);
        (Vector2 P, Vector2 A, Vector2 B)[] corners =
        {
            (tl, tl + new Vector2(leg, 0), tl + new Vector2(0, leg)),
            (tr, tr + new Vector2(-leg, 0), tr + new Vector2(0, leg)),
            (br, br + new Vector2(-leg, 0), br + new Vector2(0, -leg)),
            (bl, bl + new Vector2(leg, 0), bl + new Vector2(0, -leg)),
        };
        foreach (var c in corners)
        {
            _assistOverlay.DrawLine(c.P, c.A, new Color(0.01f, 0.015f, 0.025f, 0.55f), 5.6f, true);
            _assistOverlay.DrawLine(c.P, c.B, new Color(0.01f, 0.015f, 0.025f, 0.55f), 5.6f, true);
            _assistOverlay.DrawLine(c.P, c.A, amber, 2.8f, true);
            _assistOverlay.DrawLine(c.P, c.B, amber, 2.8f, true);
        }

        Font font = GetThemeDefaultFont();
        int fsize = Mathf.Max(11, (int)(sz.Y * 0.019f));
        string tag = $"{mod.Label}  ·  {mod.DistanceM:0.0} M";
        Vector2 dim = font.GetStringSize(tag, HorizontalAlignment.Left, -1, fsize);
        var pad = new Vector2(10.0f, 5.0f);
        var pillRect = new Rect2(
            new Vector2(Mathf.Clamp(box.Position.X, 14.0f, Mathf.Max(14.0f, sz.X - dim.X - pad.X * 2.0f - 14.0f)), Mathf.Max(14.0f, box.Position.Y - dim.Y - pad.Y * 2.0f - 8.0f)),
            dim + pad * 2.0f);
        _assistOverlay.DrawStyleBox(_modBadgeBox, pillRect);
        _assistOverlay.DrawString(font, pillRect.Position + new Vector2(pad.X, pad.Y + fsize * 0.82f), tag, HorizontalAlignment.Left, -1, fsize, new Color(1.0f, 0.90f, 0.66f, 0.98f));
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
