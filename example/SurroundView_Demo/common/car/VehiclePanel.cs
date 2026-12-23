using Godot;

/// <summary>
/// The vehicle panel every view shares: the car from above with its sensor
/// arcs, and round buttons around it. The view in front decides, through
/// ViewState.Instance.Panel, whether they pick a camera, a view angle, or stay hidden.
/// </summary>
public partial class VehiclePanel : PanelContainer
{
    /// <summary>Camera behind every second button, clockwise from the front: front, right, rear, left.</summary>
    private static readonly int[] SideCameras = { 0, 3, 1, 2 };
    private static readonly string[] Sides = { "front", "front right", "right", "rear right", "rear", "rear left", "left", "front left" };
    private static readonly Color FaultTint = new(1.0f, 0.42f, 0.42f);

    private CarTopView _topView;
    private Button[] _buttons;

    public override void _Ready()
    {
        _topView = GetNode<CarTopView>("%TopView");
        _buttons = new[]
        {
            GetNode<Button>("%Angle0"), GetNode<Button>("%Angle1"), GetNode<Button>("%Angle2"), GetNode<Button>("%Angle3"),
            GetNode<Button>("%Angle4"), GetNode<Button>("%Angle5"), GetNode<Button>("%Angle6"), GetNode<Button>("%Angle7"),
        };
        for (int i = 0; i < _buttons.Length; i++)
        {
            int index = i;
            _buttons[i].Pressed += () => OnButtonPressed(index);
        }
        _topView.Resized += PlaceButtons;
        PanelState panel = ViewState.Instance.Panel;
        panel.ButtonsChanged += OnButtonsChanged;
        panel.CameraChanged += OnIntStateChanged;
        panel.AngleChanged += OnIntStateChanged;
        SignalHub.Instance.Camera.FaultChanged += OnFaultChanged;
        PlaceButtons();
        Refresh();
    }

    public override void _ExitTree()
    {
        if (_topView != null) _topView.Resized -= PlaceButtons;
        if (ViewState.Instance?.Panel != null)
        {
            PanelState panel = ViewState.Instance.Panel;
            panel.ButtonsChanged -= OnButtonsChanged;
            panel.CameraChanged -= OnIntStateChanged;
            panel.AngleChanged -= OnIntStateChanged;
        }
        if (SignalHub.Instance != null)
            SignalHub.Instance.Camera.FaultChanged -= OnFaultChanged;
    }

    private void OnButtonPressed(int index)
    {
        PanelState state = ViewState.Instance.Panel;
        if (state.Buttons == PanelState.ButtonMode.Cameras)
            state.Camera = SideCameras[index / 2];
        else if (state.Buttons == PanelState.ButtonMode.Angles)
            state.PickAngle(index);
        Refresh();
    }

    private void OnButtonsChanged(PanelState.ButtonMode _value) => Refresh();
    private void OnIntStateChanged(int _value) => Refresh();
    private void OnFaultChanged(Cam _index, bool _value) => Refresh();

    /// <summary>Puts every button on the ring around the car.</summary>
    private void PlaceButtons()
    {
        for (int index = 0; index < _buttons.Length; index++)
            _buttons[index].Position = _topView.Position + _topView.RingPoint(index) - _buttons[index].Size * 0.5f;
    }

    /// <summary>Four camera buttons for the 2D view, eight view angle buttons for the 3D view.</summary>
    private void Refresh()
    {
        PanelState state = ViewState.Instance.Panel;
        bool cameras = state.Buttons == PanelState.ButtonMode.Cameras;
        bool angles = state.Buttons == PanelState.ButtonMode.Angles;
        for (int index = 0; index < _buttons.Length; index++)
        {
            Button button = _buttons[index];
            int cam = SideCameras[index / 2];
            button.Visible = angles || (cameras && index % 2 == 0);
            button.SetPressedNoSignal(angles ? index == state.Angle : cam == state.Camera);
            string sideLabel = Sides[index];
            button.TooltipText = angles ? $"View from the {sideLabel}" : $"{char.ToUpper(sideLabel[0])}{sideLabel[1..]} camera";
            button.SelfModulate = cameras && SignalHub.Instance.Camera.GetFault((Cam)cam) ? FaultTint : Colors.White;
        }
        _topView.ActiveCamera = cameras ? state.Camera : -1;
        if (angles)
            _topView.Path = CarTopView.PathMode.ByGear;
        else if (cameras && state.Camera == 0)
            _topView.Path = CarTopView.PathMode.Ahead;
        else if (cameras && state.Camera == 1)
            _topView.Path = CarTopView.PathMode.Behind;
        else
            _topView.Path = CarTopView.PathMode.None;
    }
}
