extends Control
## Shell: the view area, the vehicle panel beside it, which every view shares,
## the status bar above that panel, and the dock.
##
## ViewState says whether the surround view is open. Closed, only the standby
## screen shows. While the early rear camera is up, it covers the display and
## everything else is hidden.
##
## The view area has the pixel size of the camera view: 1280 x 720. The dock
## floats over one edge of it and tells every view how much room it takes.
##
## Views are exclusive and fill the view host. Overlays (the mirror views)
## float over them and decide for themselves when to show. Every feature is
## addressed by scene path only, so it can ship in its own pack or be left
## out without touching this script.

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
const SAFE_MARGINS: Array[int] = [132, 0, 0, 0]
const GEARS := ["P", "R", "N", "D"]
## The early rear camera, which covers the whole display while its signal is up.
const EARLY_RVC := "res://features/early_rvc/early_rvc.tscn"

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
	if ResourceLoader.exists(EARLY_RVC):
		_early = _instantiate(EARLY_RVC)
		if _early != null:
			add_child(_early)
			_early.visibility_changed.connect(_refresh_layers)
	_open_button.pressed.connect(ViewState.open_view)
	ViewState.open_changed.connect(_on_open_changed)
	ViewState.view_requested.connect(show_view)
	_refresh_layers()


## Shows the open view, the standby screen, or nothing but the early rear camera.
func _refresh_layers() -> void:
	var early: bool = _early != null and _early.visible
	var shown: bool = ViewState.open and not early
	_stage.visible = shown
	_side.visible = shown
	_dock.visible = shown
	_standby.visible = not ViewState.open and not early
	_open_button.disabled = not ViewState.can_open()


func _on_open_changed(_value: bool) -> void:
	_refresh_layers()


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
