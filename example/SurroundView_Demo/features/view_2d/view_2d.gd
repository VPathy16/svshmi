extends Control
## 2D view: the selected camera in a view of exactly 1280 x 720 pixels. Pick a camera with the
## camera buttons around the car on the shared vehicle panel, or from the
## selector on the view. The front and rear cameras carry guidelines; the
## side cameras do not.
## A pill on the view gives the nearest obstacle while one is in range.
## The tune button beside the selector opens the quick settings: guidelines on
## or off, and the brightness of the camera image.

const TITLES := ["Front Camera", "Rear Camera", "Left Camera", "Right Camera"]

@export var default_camera: SignalEnums.Cam = SignalEnums.Cam.FRONT
## Pixel size of the camera view. The shell gives the view exactly this size; run alone, it keeps the shape.
@export var view_size := Vector2i(1280, 720)

@onready var _frame: AspectRatioContainer = %Frame
@onready var _safe: MarginContainer = %Safe
@onready var _camera_view: CameraView = %CameraView
@onready var _selector: OptionButton = %Selector
@onready var _tune: Button = %Tune
@onready var _quick_panel: Control = %QuickPanel
@onready var _quick_guidelines: CheckButton = %QuickGuidelines
@onready var _quick_brightness: HSlider = %QuickBrightness
@onready var _guidelines: GuidelineOverlay = %Guidelines
@onready var _nearest_pill: Control = %NearestPill
@onready var _nearest: Label = %Nearest


func _ready() -> void:
	_frame.ratio = float(view_size.x) / view_size.y
	for cam in TITLES.size():
		_selector.add_item(TITLES[cam], cam)
	_selector.item_selected.connect(_on_selector_item_selected)
	ViewState.panel.camera_changed.connect(_on_panel_camera_changed)
	visibility_changed.connect(_claim_panel)
	select_camera(SignalEnums.Cam.REAR if SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE else default_camera)
	_claim_panel()
	_tune.toggled.connect(_on_tune_toggled)
	_quick_guidelines.toggled.connect(_on_quick_guidelines_toggled)
	_quick_brightness.min_value = ViewSettings.BRIGHTNESS_MIN
	_quick_brightness.max_value = ViewSettings.BRIGHTNESS_MAX
	_quick_brightness.value_changed.connect(_on_quick_brightness_changed)
	_quick_brightness.drag_ended.connect(_on_quick_brightness_drag_ended)
	ViewState.settings.changed.connect(_refresh_quick_settings)
	_refresh_quick_settings()
	SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)
	SignalHub.Sensor.UltrasonicDistanceChanged.connect(_on_distance_changed)
	_refresh_nearest()


## Shows this camera in the view and marks it on the vehicle panel.
func select_camera(cam: SignalEnums.Cam) -> void:
	_camera_view.cam = cam
	_selector.select(_selector.get_item_index(cam))
	_guidelines.visible = cam == SignalEnums.Cam.FRONT or cam == SignalEnums.Cam.REAR
	ViewState.panel.camera = cam


## Asks the shared vehicle panel for the four camera buttons while this view is in front.
## Closes the quick settings when the view leaves the front.
func _claim_panel() -> void:
	if is_visible_in_tree():
		ViewState.panel.buttons = PanelState.Buttons.CAMERAS
	else:
		_tune.button_pressed = false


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


func _on_selector_item_selected(index: int) -> void:
	select_camera(_selector.get_item_id(index) as SignalEnums.Cam)


## The tune button opens the quick settings over the camera image.
func _on_tune_toggled(pressed: bool) -> void:
	_quick_panel.visible = pressed


## Shows what the settings hold, also after they were changed elsewhere.
func _refresh_quick_settings() -> void:
	var settings: ViewSettings = ViewState.settings
	_quick_brightness.set_value_no_signal(settings.camera_brightness)
	_quick_guidelines.set_pressed_no_signal(settings.static_guidelines or settings.dynamic_guidelines)


## One switch for the guidelines of this view.
func _on_quick_guidelines_toggled(pressed: bool) -> void:
	ViewState.settings.static_guidelines = pressed
	ViewState.settings.dynamic_guidelines = pressed
	ViewState.settings.save()


func _on_quick_brightness_changed(value: float) -> void:
	ViewState.settings.camera_brightness = value


func _on_quick_brightness_drag_ended(_value_changed: bool) -> void:
	ViewState.settings.save()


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
