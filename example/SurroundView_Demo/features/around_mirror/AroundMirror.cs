using Godot;

/// <summary>
/// Around view mirror: a band with the rear feed, flipped like a mirror.
/// Opens on reverse gear, or when the shell pins it with SetActive().
/// </summary>
public partial class AroundMirror : Control
{
    private bool _pinned;

    public override void _Ready()
    {
        MouseFilter = MouseFilterEnum.Ignore;
        SignalHub.Instance.Vehicle.GearChanged += OnGearChanged;
        Refresh();
    }

    public override void _ExitTree()
    {
        if (SignalHub.Instance != null)
            SignalHub.Instance.Vehicle.GearChanged -= OnGearChanged;
    }

    /// <summary>Called by the shell when its button is toggled.</summary>
    public void SetActive(bool active)
    {
        _pinned = active;
        Refresh();
    }

    private void OnGearChanged(Gear _value) => Refresh();

    private void Refresh()
    {
        Visible = _pinned || SignalHub.Instance.Vehicle.Gear == Gear.Reverse;
    }
}
