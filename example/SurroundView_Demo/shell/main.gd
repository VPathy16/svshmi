extends Control
## Shell: the view area, the vehicle panel beside it, which every view shares,
## the status bar above that panel, safety degraded banner, and the dock.
##
## ViewState drives the lifecycle state machine (STANDBY / OPEN / REVERSE_HOLD /
## EARLY_RVC / DEGRADED). Features are addressed by scene path only so each can
## ship in its own .pck pack without modifying this shell.

const VIEWS := {
	&"view_2d": "res://features/view_2d/view_2d.tscn",
	&"view_3d": "res://features/view_3d/view_3d.tscn",
	&"settings": "res://features/settings/settings.tscn",
}
const OVERLAYS := {
	&"around_mirror": "res://features/around_mirror/around_mirror.tscn",
	&"blind_mirror": "res://features/blind_mirror/blind_mirror.tscn",
}
const START_VIEW := &"view_2d"
const PACK_DIR := "packs"
const FADE_SECONDS := 0.18
## Room the dock takes from each edge of the view area, in pixels: left, top,
## right, bottom. Views keep their own buttons and labels inside it.
const SAFE_MARGINS: Array[int] = [0, 0, 0, 0]
const GEARS := ["P", "R", "N", "D"]
## The early rear camera, which covers the whole display while its signal is up.
const EARLY_RVC := "res://features/early_rvc/early_rvc.tscn"
const DIAG_HUD := "res://common/diagnostics/diagnostics_hud.tscn"

@onready var _stage: Control = %Stage
@onready var _side: Control = %Side
@onready var _dock: Control = %Dock
@onready var _standby: Control = %Standby
@onready var _open_button: Button = %OpenButton
@onready var _view_host: Control = %ViewHost
@onready var _overlay_host: Control = %OverlayHost
@onready var _icons: BoxContainer = %Icons
@onready var _clock: Label = %Clock
@onready var _clock_timer: Timer = %ClockTimer
@onready var _speed: Label = %Speed
@onready var _gear: Label = %Gear
@onready var _gear_chip: PanelContainer = %GearChip
@onready var _cam_health: Label = %CamHealth
@onready var _cam_health_chip: PanelContainer = %CamHealthChip
@onready var _safety_banner: Control = %SafetyBanner
@onready var _safety_label: Label = %SafetyLabel
@onready var _hold_pill: Control = %HoldPill
@onready var _hold_label: Label = %HoldLabel

var _views := {}
var _overlays := {}
var _early: Control


func _ready() -> void:
	_load_feature_packs()
	for id: StringName in OVERLAYS:
		var overlay := _instantiate(OVERLAYS[id])
		if overlay != null:
			_overlay_host.add_child(overlay)
			_overlays[id] = overlay
	for button in _dock_buttons():
		var id: StringName = button.get_meta(&"feature")
		if VIEWS.has(id):
			button.disabled = not ResourceLoader.exists(VIEWS[id])
			button.pressed.connect(show_view.bind(id))
		elif _overlays.has(id):
			var overlay: Control = _overlays[id]
			button.set_pressed_no_signal(overlay.visible)
			button.toggled.connect(_on_overlay_toggled.bind(id))
			overlay.visibility_changed.connect(_on_overlay_visibility_changed.bind(button, overlay))
		else:
			button.disabled = true
	if VIEWS.has(START_VIEW):
		show_view(START_VIEW)
	_clock_timer.timeout.connect(_refresh_clock)
	_refresh_clock()
	SignalHub.Vehicle.SpeedChanged.connect(_on_speed_changed)
	_on_speed_changed(SignalHub.Vehicle.Speed)
	SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)
	_on_gear_changed(SignalHub.Vehicle.Gear)
	SignalHub.Camera.FaultChanged.connect(_on_camera_fault_changed)
	_refresh_cam_health()
	if ResourceLoader.exists(EARLY_RVC):
		_early = _instantiate(EARLY_RVC)
		if _early != null:
			add_child(_early)
			_early.visibility_changed.connect(_refresh_layers)
	if ResourceLoader.exists(DIAG_HUD):
		var hud_scene := load(DIAG_HUD) as PackedScene
		if hud_scene != null:
			var hud := hud_scene.instantiate() as Control
			if hud != null:
				add_child(hud)
	_open_button.pressed.connect(ViewState.open_view)
	ViewState.open_changed.connect(_on_open_changed)
	ViewState.mode_changed.connect(_on_mode_changed)
	ViewState.view_requested.connect(show_view)
	ViewState.hold_changed.connect(_on_hold_changed)
	_refresh_layers()
	_refresh_safety_banner()


func _on_camera_fault_changed(_index: int, _faulted: bool) -> void:
	_refresh_cam_health()


func _refresh_cam_health() -> void:
	var ok := 0
	for i in SignalEnums.CAM_COUNT:
		if not SignalHub.Camera.GetFault(i):
			ok += 1
	var box := _cam_health_chip.get_theme_stylebox(&"panel").duplicate() as StyleBoxFlat
	if ok == SignalEnums.CAM_COUNT:
		_cam_health.text = "●  4/4 CAM"
		_cam_health.add_theme_color_override(&"font_color", Color(0.32, 0.90, 0.58))
		if box != null:
			box.bg_color = Color(0.06, 0.19, 0.12, 0.94)
			box.border_color = Color(0.20, 0.78, 0.46, 0.50)
			_cam_health_chip.add_theme_stylebox_override(&"panel", box)
	else:
		_cam_health.text = "▲  %d/%d FAULT" % [ok, SignalEnums.CAM_COUNT]
		_cam_health.add_theme_color_override(&"font_color", Color(1.0, 0.44, 0.42))
		if box != null:
			box.bg_color = Color(0.28, 0.06, 0.08, 0.94)
			box.border_color = Color(0.96, 0.30, 0.28, 0.72)
			_cam_health_chip.add_theme_stylebox_override(&"panel", box)


func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_F12:
		ViewState.toggle_diagnostics()


## Shows the open view, the standby screen, or nothing but the early rear camera.
func _refresh_layers() -> void:
	var early: bool = _early != null and _early.visible
	var shown: bool = ViewState.open and not early
	_stage.visible = shown
	_side.visible = shown
	_dock.visible = shown
	_standby.visible = not ViewState.open and not early
	_open_button.disabled = not ViewState.can_open()
	_refresh_safety_banner()


func _on_open_changed(_value: bool) -> void:
	_refresh_layers()


func _on_mode_changed(_mode: int) -> void:
	_refresh_safety_banner()


func _refresh_safety_banner() -> void:
	var show_banner: bool = ViewState.degraded and _stage.visible
	_safety_banner.visible = show_banner
	if show_banner:
		_safety_label.text = "DEGRADED: %s  —  Check surroundings directly" % ViewState.degraded_reason


func _on_hold_changed(remaining_sec: float) -> void:
	_hold_pill.visible = remaining_sec > 0.05 and _stage.visible
	if _hold_pill.visible:
		_hold_label.text = "Hold  %.1fs" % remaining_sec


## The buttons of the dock that stand for a feature.
func _dock_buttons() -> Array[Button]:
	var buttons: Array[Button] = []
	for node in _icons.get_children():
		if node is Button and node.has_meta(&"feature"):
			buttons.append(node as Button)
	return buttons


func _refresh_clock() -> void:
	var now := Time.get_time_dict_from_system()
	var hour: int = now.hour % 12
	_clock.text = "%d:%02d" % [12 if hour == 0 else hour, now.minute]


func _on_speed_changed(value: float) -> void:
	_speed.text = "%d km/h" % roundi(value)
	_open_button.disabled = not ViewState.can_open()


func _on_gear_changed(value: SignalEnums.Gear) -> void:
	_gear.text = GEARS[value]
	if value == SignalEnums.Gear.REVERSE:
		var rbox := StyleBoxFlat.new()
		rbox.bg_color = Color(0.76, 0.14, 0.16, 1.0)
		rbox.set_corner_radius_all(9)
		_gear_chip.add_theme_stylebox_override(&"panel", rbox)
		_gear.add_theme_color_override(&"font_color", Color(1, 1, 1, 1))
	else:
		_gear_chip.remove_theme_stylebox_override(&"panel")
		_gear.remove_theme_color_override(&"font_color")
	_open_button.disabled = not ViewState.can_open()


## Shows one view and hides the others. Views are created on first use and fade in.
func show_view(id: StringName) -> void:
	if not VIEWS.has(id):
		return
	if not _views.has(id):
		var created := _instantiate(VIEWS[id])
		if created == null:
			return
		created.visible = false
		_view_host.add_child(created)
		if created.has_method(&"set_safe_margins"):
			created.callv(&"set_safe_margins", SAFE_MARGINS)
		_views[id] = created
	for key: StringName in _views:
		var view: Control = _views[key]
		if key == id and not view.visible:
			view.modulate.a = 0.0
			view.visible = true
			create_tween().tween_property(view, ^"modulate:a", 1.0, FADE_SECONDS)
		elif key != id:
			view.visible = false
	for button in _dock_buttons():
		var feature: StringName = button.get_meta(&"feature")
		if VIEWS.has(feature):
			button.set_pressed_no_signal(feature == id)


func _on_overlay_toggled(pressed: bool, id: StringName) -> void:
	var overlay: Control = _overlays[id]
	if overlay.has_method(&"set_active"):
		overlay.call(&"set_active", pressed)


func _on_overlay_visibility_changed(button: Button, overlay: Control) -> void:
	button.set_pressed_no_signal(overlay.visible)


func _instantiate(path: String) -> Control:
	if not ResourceLoader.exists(path):
		push_warning("Feature scene missing: %s" % path)
		return null
	var scene := load(path) as PackedScene
	if scene == null:
		return null
	var node := scene.instantiate() as Control
	if node != null:
		node.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	return node


## Loads every feature pack found in the "packs" folder beside the executable.
func _load_feature_packs() -> void:
	var dir := OS.get_executable_path().get_base_dir().path_join(PACK_DIR)
	if not DirAccess.dir_exists_absolute(dir):
		return
	for file in DirAccess.get_files_at(dir):
		if file.get_extension() == "pck" and not ProjectSettings.load_resource_pack(dir.path_join(file)):
			push_warning("Could not load feature pack: %s" % file)
