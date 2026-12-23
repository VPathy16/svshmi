using Godot;

/// <summary>
/// What the shared vehicle panel offers around the car and what was picked on it.
/// The view in front says which buttons it wants. The panel reports taps here.
/// Neither knows the other: both only talk to this object on ViewState.
/// </summary>
[GlobalClass]
public partial class PanelState : Resource
{
    public enum ButtonMode { None, Cameras, Angles }

    /// <summary>View angles around the car: 0 is the front, then clockwise in 45 degree steps.</summary>
    public const int AngleCount = 8;

    [Signal] public delegate void ButtonsChangedEventHandler(ButtonMode value);
    [Signal] public delegate void CameraChangedEventHandler(int value);
    [Signal] public delegate void AngleChangedEventHandler(int value);
    /// <summary>A view angle button was tapped. Sent every time, also for the angle already chosen.</summary>
    [Signal] public delegate void AnglePickedEventHandler(int value);

    private ButtonMode _buttons = ButtonMode.None;
    private int _camera;
    private int _angle = -1;

    /// <summary>Buttons the view in front asks for: one per camera, one per view angle, or none.</summary>
    public ButtonMode Buttons
    {
        get => _buttons;
        set
        {
            if (_buttons == value) return;
            _buttons = value;
            EmitSignal(SignalName.ButtonsChanged, (int)value);
        }
    }

    /// <summary>Camera shown in the 2D view, in Cam order.</summary>
    public int Camera
    {
        get => _camera;
        set
        {
            if (_camera == value) return;
            _camera = value;
            EmitSignal(SignalName.CameraChanged, value);
        }
    }

    /// <summary>View angle the 3D view sits at, or -1 once it has been dragged away from it.</summary>
    public int Angle
    {
        get => _angle;
        set
        {
            if (_angle == value) return;
            _angle = value;
            EmitSignal(SignalName.AngleChanged, value);
        }
    }

    /// <summary>Called by the panel when a view angle button is tapped.</summary>
    public void PickAngle(int value)
    {
        Angle = value;
        EmitSignal(SignalName.AnglePicked, value);
    }
}
