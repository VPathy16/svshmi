using Godot;

/// <summary>
/// Early rear camera: while SignalHub.Instance.Camera.EarlyRvc is true, the rear camera
/// fills the whole display and nothing else is drawn.
/// </summary>
public partial class EarlyRvc : Control
{
    public override void _Ready()
    {
        SignalHub.Instance.Camera.EarlyRvcChanged += OnEarlyRvcChanged;
        OnEarlyRvcChanged(SignalHub.Instance.Camera.EarlyRvc);
    }

    public override void _ExitTree()
    {
        if (SignalHub.Instance != null)
            SignalHub.Instance.Camera.EarlyRvcChanged -= OnEarlyRvcChanged;
    }

    private void OnEarlyRvcChanged(bool value) => Visible = value;
}
