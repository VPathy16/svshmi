using System.Collections.Generic;
using Godot;

/// <summary>
/// Shell: the view area, the shared vehicle panel, status bar, safety banner, and dock.
/// Features are addressed by scene path only so each can ship in its own .pck pack.
/// </summary>
public partial class Main : Control
{
    private static readonly Dictionary<StringName, string> Views = new()
    {
        ["view_2d"] = "res://features/view_2d/view_2d.tscn",
        ["view_3d"] = "res://features/view_3d/view_3d.tscn",
        ["settings"] = "res://features/settings/settings.tscn",
    };
    private static readonly Dictionary<StringName, string> Overlays = new()
    {
        ["around_mirror"] = "res://features/around_mirror/around_mirror.tscn",
        ["blind_mirror"] = "res://features/blind_mirror/blind_mirror.tscn",
    };
    private static readonly StringName StartView = new("view_2d");
    private const string PackDir = "packs";
    private const double FadeSeconds = 0.18;
    private static readonly int[] SafeMargins = { 0, 0, 0, 0 };
    private static readonly string[] Gears = { "P", "R", "N", "D" };
    private const string EarlyRvcPath = "res://features/early_rvc/early_rvc.tscn";
    private const string ServiceCalPath = "res://features/service_cal/service_cal.tscn";
    private const string DiagHudPath = "res://common/diagnostics/diagnostics_hud.tscn";

    private Control _stage;
    private Control _side;
    private Control _dock;
    private Control _standby;
    private Button _openButton;
    private Control _viewHost;
    private Control _overlayHost;
    private BoxContainer _icons;
    private Label _clock;
    private Timer _clockTimer;
    private Label _speed;
    private Label _gear;
    private PanelContainer _gearChip;
    private Label[] _prnd;
    private Label _camHealth;
    private PanelContainer _camHealthChip;
    private Control _safetyBanner;
    private Label _safetyLabel;
    private Control _holdPill;
    private Label _holdLabel;

    private readonly Dictionary<StringName, Control> _views = new();
    private readonly Dictionary<StringName, Control> _overlays = new();
    private Control _early;
    private Control _serviceCal;

    public override void _Ready()
    {
        _stage = GetNode<Control>("%Stage");
        _side = GetNode<Control>("%Side");
        _dock = GetNode<Control>("%Dock");
        _standby = GetNode<Control>("%Standby");
        _openButton = GetNode<Button>("%OpenButton");
        _viewHost = GetNode<Control>("%ViewHost");
        _overlayHost = GetNode<Control>("%OverlayHost");
        _icons = GetNode<BoxContainer>("%Icons");
        _clock = GetNode<Label>("%Clock");
        _clockTimer = GetNode<Timer>("%ClockTimer");
        _speed = GetNode<Label>("%Speed");
        _gear = GetNode<Label>("%Gear");
        _gearChip = GetNode<PanelContainer>("%GearChip");
        _prnd = new[] { GetNodeOrNull<Label>("%GearP"), GetNodeOrNull<Label>("%GearR"), GetNodeOrNull<Label>("%GearN"), GetNodeOrNull<Label>("%GearD") };
        _camHealth = GetNode<Label>("%CamHealth");
        _camHealthChip = GetNode<PanelContainer>("%CamHealthChip");
        _safetyBanner = GetNode<Control>("%SafetyBanner");
        _safetyLabel = GetNode<Label>("%SafetyLabel");
        _holdPill = GetNode<Control>("%HoldPill");
        _holdLabel = GetNode<Label>("%HoldLabel");

        LoadFeaturePacks();
        foreach (var pair in Overlays)
        {
            Control overlay = InstantiateFeature(pair.Value);
            if (overlay != null)
            {
                _overlayHost.AddChild(overlay);
                _overlays[pair.Key] = overlay;
            }
        }
        foreach (Button button in DockButtons())
        {
            StringName id = button.GetMeta("feature").AsStringName();
            if (Views.TryGetValue(id, out string viewPath))
            {
                button.Disabled = !ResourceLoader.Exists(viewPath);
                button.Pressed += () => ShowView(id);
            }
            else if (_overlays.TryGetValue(id, out Control overlay))
            {
                button.SetPressedNoSignal(overlay.Visible);
                button.Toggled += (pressed) => OnOverlayToggled(pressed, id);
                overlay.VisibilityChanged += () => button.SetPressedNoSignal(overlay.Visible);
            }
            else
            {
                button.Disabled = true;
            }
        }
        if (Views.ContainsKey(StartView)) ShowView(StartView);
        _clockTimer.Timeout += RefreshClock;
        RefreshClock();
        var hub = SignalHub.Instance;
        hub.Vehicle.SpeedChanged += OnSpeedChanged;
        OnSpeedChanged(hub.Vehicle.Speed);
        hub.Vehicle.GearChanged += OnGearChanged;
        OnGearChanged(hub.Vehicle.Gear);
        hub.Camera.FaultChanged += OnCameraFaultChanged;
        RefreshCamHealth();
        if (ResourceLoader.Exists(EarlyRvcPath))
        {
            _early = InstantiateFeature(EarlyRvcPath);
            if (_early != null)
            {
                AddChild(_early);
                _early.VisibilityChanged += RefreshLayers;
            }
        }
        if (_safetyBanner != null) MoveChild(_safetyBanner, GetChildCount() - 1);
        if (ResourceLoader.Exists(DiagHudPath) && GD.Load<PackedScene>(DiagHudPath) is PackedScene hudScene)
        {
            if (hudScene.Instantiate() is Control hud) AddChild(hud);
        }
        _openButton.Pressed += OnOpenButtonPressed;
        var vs = ViewState.Instance;
        vs.OpenChanged += OnOpenChanged;
        vs.ModeChanged += OnModeChanged;
        vs.ViewRequested += ShowView;
        vs.HoldChanged += OnHoldChanged;
        vs.ServiceCalibrationChanged += OnServiceCalibrationChanged;
        if (vs.ServiceCalibrationOpen) OnServiceCalibrationChanged(true);
        RefreshLayers();
        RefreshSafetyBanner();
    }

    public override void _ExitTree()
    {
        if (_clockTimer != null) _clockTimer.Timeout -= RefreshClock;
        if (_openButton != null) _openButton.Pressed -= OnOpenButtonPressed;
        if (_early != null) _early.VisibilityChanged -= RefreshLayers;
        var hub = SignalHub.Instance;
        if (hub != null)
        {
            hub.Vehicle.SpeedChanged -= OnSpeedChanged;
            hub.Vehicle.GearChanged -= OnGearChanged;
            hub.Camera.FaultChanged -= OnCameraFaultChanged;
        }
        var vs = ViewState.Instance;
        if (vs != null)
        {
            vs.OpenChanged -= OnOpenChanged;
            vs.ModeChanged -= OnModeChanged;
            vs.ViewRequested -= ShowView;
            vs.HoldChanged -= OnHoldChanged;
            vs.ServiceCalibrationChanged -= OnServiceCalibrationChanged;
        }
    }

    private void OnOpenButtonPressed() => ViewState.Instance.OpenView();

    private void OnServiceCalibrationChanged(bool open)
    {
        if (open && _serviceCal == null && ResourceLoader.Exists(ServiceCalPath))
        {
            _serviceCal = InstantiateFeature(ServiceCalPath);
            if (_serviceCal != null)
            {
                _serviceCal.ZIndex = 22;
                AddChild(_serviceCal);
                if (_safetyBanner != null) MoveChild(_safetyBanner, GetChildCount() - 1);
            }
        }
        if (_serviceCal != null)
            _serviceCal.Visible = open;
    }

    private void OnCameraFaultChanged(Cam _index, bool _faulted) { RefreshCamHealth(); RefreshSafetyBanner(); }

    private void RefreshCamHealth()
    {
        int ok = 0;
        for (int i = 0; i < CameraSignals.CamCount; i++)
            if (!SignalHub.Instance.Camera.GetFault((Cam)i)) ok++;
        var box = _camHealthChip.GetThemeStylebox("panel").Duplicate() as StyleBoxFlat;
        if (ok == CameraSignals.CamCount)
        {
            _camHealth.Text = $"●  {CameraSignals.CamCount}/{CameraSignals.CamCount} OPTICS";
            _camHealth.AddThemeColorOverride("font_color", new Color(0.32f, 0.92f, 0.62f));
            if (box != null)
            {
                box.BgColor = new Color(0.04f, 0.16f, 0.11f, 0.94f);
                box.BorderColor = new Color(0.22f, 0.82f, 0.50f, 0.42f);
                _camHealthChip.AddThemeStyleboxOverride("panel", box);
            }
        }
        else
        {
            _camHealth.Text = $"▲  {ok}/{CameraSignals.CamCount} FAULT";
            _camHealth.AddThemeColorOverride("font_color", new Color(1.0f, 0.44f, 0.42f));
            if (box != null)
            {
                box.BgColor = new Color(0.26f, 0.05f, 0.07f, 0.94f);
                box.BorderColor = new Color(0.96f, 0.30f, 0.28f, 0.72f);
                _camHealthChip.AddThemeStyleboxOverride("panel", box);
            }
        }
    }

    public override void _UnhandledKeyInput(InputEvent @event)
    {
        if (@event is InputEventKey key && key.Pressed && !key.Echo)
        {
            if (key.Keycode == Key.F12) ViewState.Instance.ToggleDiagnostics();
            if (key.Keycode == Key.F9) ViewState.Instance.SetServiceCalibrationOpen(!ViewState.Instance.ServiceCalibrationOpen);
        }
    }

    private void RefreshLayers()
    {
        var vs = ViewState.Instance;
        bool early = _early != null && _early.Visible;
        bool shown = vs.Open && !early;
        _stage.Visible = shown;
        _side.Visible = shown;
        _dock.Visible = shown;
        _standby.Visible = !vs.Open && !early;
        _openButton.Disabled = !vs.CanOpen();
        RefreshSafetyBanner();
    }

    private void OnOpenChanged(bool _value) => RefreshLayers();
    private void OnModeChanged(HmiMode _mode) => RefreshSafetyBanner();

    private void RefreshSafetyBanner()
    {
        var vs = ViewState.Instance;
        bool early = _early != null && _early.Visible;
        bool showBanner = vs.Degraded && (_stage.Visible || early);
        _safetyBanner.Visible = showBanner;
        if (showBanner)
            _safetyLabel.Text = $"DEGRADED: {vs.DegradedReason}  —  Check surroundings directly";
    }

    private void OnHoldChanged(float remainingSec)
    {
        _holdPill.Visible = remainingSec > 0.05f && _stage.Visible;
        if (_holdPill.Visible)
            _holdLabel.Text = $"Hold  {remainingSec:0.0}s";
    }

    private List<Button> DockButtons()
    {
        var buttons = new List<Button>();
        foreach (Node node in _icons.GetChildren())
        {
            if (node is Button btn && btn.HasMeta("feature"))
                buttons.Add(btn);
        }
        return buttons;
    }

    private void RefreshClock()
    {
        var now = Time.GetTimeDictFromSystem();
        int hour = now["hour"].AsInt32() % 12;
        int minute = now["minute"].AsInt32();
        _clock.Text = $"{(hour == 0 ? 12 : hour)}:{minute:D2}";
    }

    private void OnSpeedChanged(float value)
    {
        _speed.Text = $"{Mathf.RoundToInt(value)} km/h";
        _openButton.Disabled = !ViewState.Instance.CanOpen();
    }

    private void OnGearChanged(Gear value)
    {
        int activeIdx = (int)value;
        _gear.Text = Gears[activeIdx];
        if (_prnd != null)
        {
            for (int i = 0; i < _prnd.Length; i++)
            {
                if (_prnd[i] == null) continue;
                bool isAct = i == activeIdx;
                Color c = isAct ? (i == 1 ? new Color(1.0f, 0.42f, 0.44f, 1.0f) : new Color(0.56f, 0.80f, 1.0f, 1.0f)) : new Color(0.52f, 0.58f, 0.68f, 0.42f);
                _prnd[i].AddThemeColorOverride("font_color", c);
            }
        }
        if (value == Gear.Reverse)
        {
            var rbox = new StyleBoxFlat { BgColor = new Color(0.76f, 0.14f, 0.18f, 1.0f), BorderColor = new Color(1.0f, 0.48f, 0.50f, 0.65f) };
            rbox.SetBorderWidthAll(1);
            rbox.SetCornerRadiusAll(9);
            _gearChip.AddThemeStyleboxOverride("panel", rbox);
            _gear.AddThemeColorOverride("font_color", Colors.White);
        }
        else
        {
            _gearChip.RemoveThemeStyleboxOverride("panel");
            _gear.RemoveThemeColorOverride("font_color");
        }
        _openButton.Disabled = !ViewState.Instance.CanOpen();
    }

    /// <summary>Shows one view and hides the others. Views are created on first use and fade in.</summary>
    public void ShowView(StringName id)
    {
        if (!Views.TryGetValue(id, out string scenePath)) return;
        if (!_views.ContainsKey(id))
        {
            Control created = InstantiateFeature(scenePath);
            if (created == null) return;
            created.Visible = false;
            _viewHost.AddChild(created);
            if (created.HasMethod("SetSafeMargins"))
                created.Call("SetSafeMargins", SafeMargins[0], SafeMargins[1], SafeMargins[2], SafeMargins[3]);
            _views[id] = created;
        }
        foreach (var pair in _views)
        {
            Control view = pair.Value;
            if (pair.Key == id && !view.Visible)
            {
                view.Modulate = new Color(view.Modulate.R, view.Modulate.G, view.Modulate.B, 0.0f);
                view.Visible = true;
                CreateTween().TweenProperty(view, "modulate:a", 1.0f, FadeSeconds);
            }
            else if (pair.Key != id)
            {
                view.Visible = false;
            }
        }
        foreach (Button button in DockButtons())
        {
            StringName feature = button.GetMeta("feature").AsStringName();
            if (Views.ContainsKey(feature))
                button.SetPressedNoSignal(feature == id);
        }
    }

    private void OnOverlayToggled(bool pressed, StringName id)
    {
        if (_overlays.TryGetValue(id, out Control overlay) && overlay.HasMethod("SetActive"))
            overlay.Call("SetActive", pressed);
    }

    private static Control InstantiateFeature(string path)
    {
        if (!ResourceLoader.Exists(path))
        {
            GD.PushWarning($"Feature scene missing: {path}");
            return null;
        }
        if (GD.Load<PackedScene>(path) is not PackedScene scene) return null;
        if (scene.Instantiate() is Control node)
        {
            node.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);
            return node;
        }
        return null;
    }

    /// <summary>Loads every feature pack found in the "packs" folder beside the executable.</summary>
    private static void LoadFeaturePacks()
    {
        string dir = OS.GetExecutablePath().GetBaseDir().PathJoin(PackDir);
        if (!DirAccess.DirExistsAbsolute(dir)) return;
        foreach (string file in DirAccess.GetFilesAt(dir))
        {
            if (file.GetExtension() == "pck" && !ProjectSettings.LoadResourcePack(dir.PathJoin(file)))
                GD.PushWarning($"Could not load feature pack: {file}");
        }
    }
}
