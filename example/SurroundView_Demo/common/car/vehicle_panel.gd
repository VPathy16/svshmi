extends PanelContainer
## The vehicle panel every view shares: the car from above with its sensor
## arcs, and round buttons around it. The view in front decides, through
## ViewState.panel, whether they pick a camera, a view angle, or stay hidden.

## Camera behind every second button, clockwise from the front: front, right, rear, left.
const SIDE_CAMERAS: Array[int] = [0, 3, 1, 2]
const SIDES: Array[String] = ["front", "front right", "right", "rear right", "rear", "rear left", "left", "front left"]
const FAULT_TINT := Color(1.0, 0.42, 0.42)

@onready var _top_view: CarTopView = %TopView
@onready var _buttons: Array[Button] = [
	%Angle0 as Button, %Angle1 as Button, %Angle2 as Button, %Angle3 as Button,
	%Angle4 as Button, %Angle5 as Button, %Angle6 as Button, %Angle7 as Button,
]


func _ready() -> void:
	for index in _buttons.size():
		_buttons[index].pressed.connect(_on_button_pressed.bind(index))
	_top_view.resized.connect(_place_buttons)
	ViewState.panel.buttons_changed.connect(_on_state_changed)
	ViewState.panel.camera_changed.connect(_on_state_changed)
	ViewState.panel.angle_changed.connect(_on_state_changed)
	SignalHub.Camera.FaultChanged.connect(_on_fault_changed)
	_place_buttons()
	_refresh()


func _on_button_pressed(index: int) -> void:
	if ViewState.panel.buttons == PanelState.Buttons.CAMERAS:
		ViewState.panel.camera = SIDE_CAMERAS[index / 2]
	elif ViewState.panel.buttons == PanelState.Buttons.ANGLES:
		ViewState.panel.pick_angle(index)
	_refresh()


func _on_state_changed(_value: int) -> void:
	_refresh()


func _on_fault_changed(_index: int, _value: bool) -> void:
	_refresh()


## Puts every button on the ring around the car.
func _place_buttons() -> void:
	for index in _buttons.size():
		_buttons[index].position = _top_view.position + _top_view.ring_point(index) - _buttons[index].size * 0.5


## Four camera buttons for the 2D view, eight view angle buttons for the 3D view.
func _refresh() -> void:
	var state: PanelState = ViewState.panel
	var cameras := state.buttons == PanelState.Buttons.CAMERAS
	var angles := state.buttons == PanelState.Buttons.ANGLES
	for index in _buttons.size():
		var button := _buttons[index]
		var cam := SIDE_CAMERAS[index / 2]
		button.visible = angles or (cameras and index % 2 == 0)
		button.set_pressed_no_signal(index == state.angle if angles else cam == state.camera)
		button.tooltip_text = "View from the %s" % SIDES[index] if angles else "%s camera" % SIDES[index].capitalize()
		button.self_modulate = FAULT_TINT if cameras and SignalHub.Camera.GetFault(cam) else Color.WHITE
	_top_view.active_camera = state.camera if cameras else -1
	# the predicted path shows ahead with the front camera, behind with the rear
	# camera, follows the gear in the 3D view, and is off otherwise
	if angles:
		_top_view.path = CarTopView.Path.BY_GEAR
	elif cameras and state.camera == 0:
		_top_view.path = CarTopView.Path.AHEAD
	elif cameras and state.camera == 1:
		_top_view.path = CarTopView.Path.BEHIND
	else:
		_top_view.path = CarTopView.Path.NONE
