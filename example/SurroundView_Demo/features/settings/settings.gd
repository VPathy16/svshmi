extends Control
## Settings: runtime switches and the camera brightness. Each check button carries the name
## of the ViewSettings flag it edits in its "flag" metadata.

@onready var _list: VBoxContainer = %List
@onready var _brightness: HSlider = %Brightness
@onready var _mock: CheckButton = %MockData
@onready var _safe: MarginContainer = %Safe


func _ready() -> void:
	for button in _flag_buttons():
		var flag: StringName = button.get_meta(&"flag")
		button.toggled.connect(_on_flag_toggled.bind(flag))
	_brightness.min_value = ViewSettings.BRIGHTNESS_MIN
	_brightness.max_value = ViewSettings.BRIGHTNESS_MAX
	_brightness.value_changed.connect(_on_brightness_changed)
	_brightness.drag_ended.connect(_on_brightness_drag_ended)
	ViewState.settings.changed.connect(_refresh)
	_refresh()
	_mock.set_pressed_no_signal(MockPlayer.enabled)
	_mock.toggled.connect(_on_mock_toggled)
	visibility_changed.connect(_claim_panel)
	_claim_panel()


## The shared vehicle panel shows no buttons while the settings are in front.
func _claim_panel() -> void:
	if is_visible_in_tree():
		ViewState.panel.buttons = PanelState.Buttons.NONE


## Called by the shell: the room its floating dock takes from each edge of this
## view, in pixels. The buttons and labels of the view stay inside it.
func set_safe_margins(left: int, top: int, right: int, bottom: int) -> void:
	_safe.add_theme_constant_override(&"margin_left", left)
	_safe.add_theme_constant_override(&"margin_top", top)
	_safe.add_theme_constant_override(&"margin_right", right)
	_safe.add_theme_constant_override(&"margin_bottom", bottom)


func _flag_buttons() -> Array[CheckButton]:
	var buttons: Array[CheckButton] = []
	for child in _list.get_children():
		if child is CheckButton and child.has_meta(&"flag"):
			buttons.append(child as CheckButton)
	return buttons


## Shows what the settings hold, also after they were changed elsewhere.
func _refresh() -> void:
	for button in _flag_buttons():
		button.set_pressed_no_signal(ViewState.settings.get(button.get_meta(&"flag")))
	_brightness.set_value_no_signal(ViewState.settings.camera_brightness)


func _on_flag_toggled(pressed: bool, flag: StringName) -> void:
	ViewState.settings.set(flag, pressed)
	ViewState.settings.save()


func _on_brightness_changed(value: float) -> void:
	ViewState.settings.camera_brightness = value


func _on_brightness_drag_ended(_value_changed: bool) -> void:
	ViewState.settings.save()


func _on_mock_toggled(pressed: bool) -> void:
	MockPlayer.enabled = pressed
