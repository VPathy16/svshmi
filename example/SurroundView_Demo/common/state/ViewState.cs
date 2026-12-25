using Godot;

/// <summary>
/// Autoload "ViewState": automotive HMI lifecycle state machine.
/// Manages open/standby state, speed lockout with hysteresis, reverse-exit
/// hold timer, early RVC priority, degraded safety status, and runtime settings.
/// </summary>
public partial class ViewState : Node
{
    public static ViewState Instance { get; private set; }

    /// <summary>The surround view opened or closed.</summary>
    [Signal] public delegate void OpenChangedEventHandler(bool value);
    /// <summary>Operational HMI mode changed.</summary>
    [Signal] public delegate void ModeChangedEventHandler(HmiMode mode);
    /// <summary>Asks the shell to bring a view to the front, by feature id.</summary>
    [Signal] public delegate void ViewRequestedEventHandler(StringName id);
    /// <summary>Remaining seconds in reverse-exit hold (0.0 when inactive).</summary>
    [Signal] public delegate void HoldChangedEventHandler(float remainingSec);
    /// <summary>Toggles the engineering diagnostics HUD.</summary>
    [Signal] public delegate void DiagnosticsToggledEventHandler(bool visible);
    /// <summary>Toggles the on-target EOL 4-point touchscreen camera calibration console.</summary>
    [Signal] public delegate void ServiceCalibrationChangedEventHandler(bool open);

    public const float CloseSpeedKmh = 15.0f;
    public const float ReopenSpeedKmh = 12.0f;
    public const float ReverseHoldSec = 4.0f;

    /// <summary>What the shared vehicle panel offers and what was picked on it.</summary>
    public PanelState Panel { get; } = new();
    public ViewSettings Settings { get; private set; }
    public HmiMode Mode { get; private set; } = HmiMode.Standby;
    public bool Degraded { get; private set; }
    public string DegradedReason { get; private set; } = string.Empty;
    public float ReverseHoldRemaining { get; private set; }
    public bool DiagnosticsVisible { get; private set; }
    public bool ServiceCalibrationOpen { get; private set; }
    private bool _speedLocked;
    private bool _open = false;

    /// <summary>True while the surround view is on the display. Starts closed and opens in reverse gear.</summary>
    public bool Open
    {
        get => _open;
        set
        {
            if (_open == value) return;
            _open = value;
            EmitSignal(SignalName.OpenChanged, value);
            UpdateMode();
        }
    }

    public override void _EnterTree()
    {
        Instance = this;
        Settings = ViewSettings.LoadOrDefault();
    }

    public override void _Ready()
    {
        var hub = SignalHub.Instance;
        hub.Vehicle.GearChanged += OnGearChanged;
        hub.Vehicle.SpeedChanged += OnSpeedChanged;
        hub.Camera.EarlyRvcChanged += OnEarlyRvcChanged;
        hub.SystemDegradedChanged += OnDegradedChanged;
        Degraded = hub.SystemDegraded;
        DegradedReason = hub.DegradedReason;
        SetProcess(false);
        UpdateMode();
    }

    public override void _ExitTree()
    {
        var hub = SignalHub.Instance;
        if (hub != null)
        {
            hub.Vehicle.GearChanged -= OnGearChanged;
            hub.Vehicle.SpeedChanged -= OnSpeedChanged;
            hub.Camera.EarlyRvcChanged -= OnEarlyRvcChanged;
            hub.SystemDegradedChanged -= OnDegradedChanged;
        }
    }

    public override void _Process(double delta)
    {
        if (ReverseHoldRemaining <= 0.0f)
        {
            SetProcess(false);
            return;
        }
        ReverseHoldRemaining = Mathf.Max(0.0f, ReverseHoldRemaining - (float)delta);
        EmitSignal(SignalName.HoldChanged, ReverseHoldRemaining);
        if (ReverseHoldRemaining <= 0.0f)
        {
            SetProcess(false);
            if (!Reversing()) Open = false;
            UpdateMode();
        }
    }

    /// <summary>False while the vehicle is speed-locked (with hysteresis) for manual open.</summary>
    public bool CanOpen() => Reversing() || !_speedLocked;

    /// <summary>Opens the view, from a hard key or the standby button. Returns false when refused.</summary>
    public bool OpenView()
    {
        if (!CanOpen()) return false;
        CancelHold();
        Open = true;
        return true;
    }

    public void CloseView()
    {
        CancelHold();
        if (ServiceCalibrationOpen) SetServiceCalibrationOpen(false);
        Open = false;
    }

    public void ToggleDiagnostics()
    {
        DiagnosticsVisible = !DiagnosticsVisible;
        EmitSignal(SignalName.DiagnosticsToggled, DiagnosticsVisible);
    }

    public void SetServiceCalibrationOpen(bool open)
    {
        if (ServiceCalibrationOpen == open) return;
        ServiceCalibrationOpen = open;
        if (open && !_open) OpenView();
        EmitSignal(SignalName.ServiceCalibrationChanged, open);
    }

    private void CancelHold()
    {
        if (ReverseHoldRemaining > 0.0f)
        {
            ReverseHoldRemaining = 0.0f;
            SetProcess(false);
            EmitSignal(SignalName.HoldChanged, 0.0f);
        }
    }

    private void UpdateMode()
    {
        HmiMode next = HmiMode.Standby;
        if (SignalHub.Instance.Camera.EarlyRvc)
        {
            next = HmiMode.EarlyRvc;
        }
        else if (Open)
        {
            if (Degraded) next = HmiMode.Degraded;
            else if (ReverseHoldRemaining > 0.0f) next = HmiMode.ReverseHold;
            else next = HmiMode.Open;
        }
        if (next != Mode)
        {
            Mode = next;
            EmitSignal(SignalName.ModeChanged, (int)Mode);
        }
    }

    private void OnEarlyRvcChanged(bool _value) => UpdateMode();

    private void OnDegradedChanged(bool isDegraded, string reason)
    {
        HmiMode prevMode = Mode;
        bool reasonChanged = DegradedReason != reason;
        Degraded = isDegraded;
        DegradedReason = reason;
        UpdateMode();
        if (reasonChanged && Mode == prevMode)
        {
            EmitSignal(SignalName.ModeChanged, (int)Mode);
        }
    }

    private static bool Reversing() => SignalHub.Instance.Vehicle.Gear == Gear.Reverse;

    /// <summary>Reverse gear opens the view on the rear camera.</summary>
    private void OnGearChanged(Gear value)
    {
        if (value == Gear.Reverse)
        {
            CancelHold();
            Open = true;
            Panel.Camera = (int)Cam.Rear;
            EmitSignal(SignalName.ViewRequested, new StringName("view_2d"));
        }
        else if (Open && !_speedLocked && value != Gear.Park)
        {
            ReverseHoldRemaining = ReverseHoldSec;
            SetProcess(true);
            EmitSignal(SignalName.HoldChanged, ReverseHoldRemaining);
            UpdateMode();
        }
        else if (_speedLocked)
        {
            CancelHold();
            Open = false;
        }
    }

    /// <summary>Driving off closes the view with speed hysteresis. It stays open in reverse.</summary>
    private void OnSpeedChanged(float value)
    {
        if (value > CloseSpeedKmh) _speedLocked = true;
        else if (value <= ReopenSpeedKmh) _speedLocked = false;
        if (_speedLocked && !Reversing())
        {
            CancelHold();
            Open = false;
        }
    }
}
