extends Control
## Blind view mirror: a window with the side camera of the active turn indicator.
## Opens with the indicator, or when the shell pins it with set_active().

@onready var _window: Control = %Window
@onready var _camera_view: CameraView = %CameraView
@onready var _title: Label = %Title

var _pinned := false
var _right := false


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	SignalHub.Vehicle.TurnIndicatorChanged.connect(_on_indicator_changed)
	_on_indicator_changed(SignalHub.Vehicle.TurnIndicator)


## Called by the shell when its button is toggled.
func set_active(active: bool) -> void:
	_pinned = active
	_refresh()


func _on_indicator_changed(value: SignalEnums.TurnIndicator) -> void:
	if value != SignalEnums.TurnIndicator.OFF:
		_right = value == SignalEnums.TurnIndicator.RIGHT
	_refresh()


func _refresh() -> void:
	visible = _pinned or SignalHub.Vehicle.TurnIndicator != SignalEnums.TurnIndicator.OFF
	_window.anchor_left = 0.64 if _right else 0.02
	_window.anchor_right = 0.98 if _right else 0.36
	_camera_view.cam = SignalEnums.Cam.RIGHT if _right else SignalEnums.Cam.LEFT
	_title.text = "Right blind spot" if _right else "Left blind spot"
