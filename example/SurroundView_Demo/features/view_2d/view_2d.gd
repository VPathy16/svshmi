extends Control
## 2D view: the selected camera in a clean full-bleed viewport (1176 x 688 reference).
## Pick a camera with the four camera buttons around the car on the shared vehicle panel;
## display settings live in the dedicated Settings tab on the left dock. The front and rear
## cameras carry dynamic/static guidelines; the side cameras do not.
## A pill on the top-right gives the nearest obstacle while one is in range.

@export var default_camera: SignalEnums.Cam = SignalEnums.Cam.FRONT
## Reference pixel size of the camera view.
@export var view_size := Vector2i(1176, 688)

@onready var _frame: Control = %Frame
@onready var _safe: MarginContainer = %Safe
@onready var _camera_view: CameraView = %CameraView
@onready var _guidelines: GuidelineOverlay = %Guidelines
@onready var _nearest_pill: Control = %NearestPill
@onready var _nearest: Label = %Nearest


func _ready() -> void:
	ViewState.panel.camera_changed.connect(_on_panel_camera_changed)
	visibility_changed.connect(_claim_panel)
	select_camera(SignalEnums.Cam.REAR if SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE else default_camera)
	_claim_panel()
	SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)
	SignalHub.Camera.FaultChanged.connect(_on_camera_fault_changed)
	SignalHub.Sensor.UltrasonicDistanceChanged.connect(_on_distance_changed)
	_refresh_nearest()


## Shows this camera in the view and marks it on the vehicle panel.
func select_camera(cam: SignalEnums.Cam) -> void:
	_camera_view.cam = cam
	_guidelines.active_cam = cam
	_refresh_guidelines_visibility()
	ViewState.panel.camera = cam


func _on_camera_fault_changed(index: int, _faulted: bool) -> void:
	if index == _camera_view.cam:
		_refresh_guidelines_visibility()


func _refresh_guidelines_visibility() -> void:
	var cam := _camera_view.cam
	_guidelines.visible = (cam == SignalEnums.Cam.FRONT or cam == SignalEnums.Cam.REAR) and not SignalHub.Camera.GetFault(cam)


## Asks the shared vehicle panel for the four camera buttons while this view is in front.
func _claim_panel() -> void:
	if is_visible_in_tree():
		ViewState.panel.buttons = PanelState.Buttons.CAMERAS


## Called by the shell: the room its floating dock takes from each edge of this
## view, in pixels. The buttons and labels of the view stay inside it.
func set_safe_margins(left: int, top: int, right: int, bottom: int) -> void:
	_safe.add_theme_constant_override(&"margin_left", left)
	_safe.add_theme_constant_override(&"margin_top", top)
	_safe.add_theme_constant_override(&"margin_right", right)
	_safe.add_theme_constant_override(&"margin_bottom", bottom)


func _on_panel_camera_changed(value: int) -> void:
	if value != _camera_view.cam:
		select_camera(value as SignalEnums.Cam)


## Reverse gear brings up the rear camera; leaving reverse returns to the front.
func _on_gear_changed(value: SignalEnums.Gear) -> void:
	select_camera(SignalEnums.Cam.REAR if value == SignalEnums.Gear.REVERSE else SignalEnums.Cam.FRONT)


func _on_distance_changed(_index: int, _value: float) -> void:
	_refresh_nearest()


func _refresh_nearest() -> void:
	var nearest := INF
	for index in SignalEnums.ULTRASONIC_DISTANCE_COUNT:
		nearest = minf(nearest, SignalHub.Sensor.GetUltrasonicDistance(index))
	_nearest_pill.visible = nearest <= 1.5
	_nearest.text = "Obstacle  %.1f m" % nearest
