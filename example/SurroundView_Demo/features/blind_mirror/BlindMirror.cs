using Godot;

/// <summary>
/// Blind view mirror: a machined PIP window with the side camera of the active turn indicator.
/// Opens with the indicator, or when the shell pins it with SetActive().
/// </summary>
public partial class BlindMirror : Control
{
    private Control _shadow;
    private Control _window;
    private CameraView _cameraView;
    private Label _title;

    private bool _pinned;
    private bool _right;

    public override void _Ready()
    {
        _shadow = GetNodeOrNull<Control>("%WindowShadow");
        _window = GetNode<Control>("%Window");
        _cameraView = GetNode<CameraView>("%CameraView");
        _title = GetNode<Label>("%Title");
        MouseFilter = MouseFilterEnum.Ignore;
        SignalHub.Instance.Vehicle.TurnIndicatorChanged += OnIndicatorChanged;
        OnIndicatorChanged(SignalHub.Instance.Vehicle.TurnIndicator);
    }

    public override void _ExitTree()
    {
        if (SignalHub.Instance != null)
            SignalHub.Instance.Vehicle.TurnIndicatorChanged -= OnIndicatorChanged;
    }

    /// <summary>Called by the shell when its button is toggled.</summary>
    public void SetActive(bool active)
    {
        _pinned = active;
        Refresh();
    }

    private void OnIndicatorChanged(TurnIndicator value)
    {
        if (value != TurnIndicator.Off)
            _right = value == TurnIndicator.Right;
        Refresh();
    }

    private void Refresh()
    {
        Visible = _pinned || SignalHub.Instance.Vehicle.TurnIndicator != TurnIndicator.Off;
        float aL = _right ? 0.64f : 0.02f;
        float aR = _right ? 0.98f : 0.36f;
        _window.AnchorLeft = aL;
        _window.AnchorRight = aR;
        if (_shadow != null)
        {
            _shadow.AnchorLeft = aL;
            _shadow.AnchorRight = aR;
        }
        _cameraView.Cam = _right ? Cam.Right : Cam.Left;
        _title.Text = _right ? "BLIND SPOT  ·  RIGHT" : "BLIND SPOT  ·  LEFT";
    }
}
