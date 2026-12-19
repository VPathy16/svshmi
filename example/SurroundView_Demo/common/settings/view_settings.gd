class_name ViewSettings
extends Resource
## What the driver can change at runtime. Saved to user://.
##
## Features read these values and redraw on the changed signal.

const SAVE_PATH := "user://view_settings.tres"
const BRIGHTNESS_MIN := 0.6
const BRIGHTNESS_MAX := 1.4

@export var static_guidelines := true:
	set(value):
		if static_guidelines == value:
			return
		static_guidelines = value
		emit_changed()

@export var dynamic_guidelines := true:
	set(value):
		if dynamic_guidelines == value:
			return
		dynamic_guidelines = value
		emit_changed()

@export var top_view_guidelines := true:
	set(value):
		if top_view_guidelines == value:
			return
		top_view_guidelines = value
		emit_changed()

@export var guidelines_3d := true:
	set(value):
		if guidelines_3d == value:
			return
		guidelines_3d = value
		emit_changed()

## Brightness of every camera image. 1 shows it as delivered.
@export_range(0.6, 1.4, 0.05) var camera_brightness := 1.0:
	set(value):
		value = clampf(value, BRIGHTNESS_MIN, BRIGHTNESS_MAX)
		if is_equal_approx(camera_brightness, value):
			return
		camera_brightness = value
		emit_changed()


static func load_or_default() -> ViewSettings:
	if ResourceLoader.exists(SAVE_PATH):
		var saved := ResourceLoader.load(SAVE_PATH) as ViewSettings
		if saved != null:
			return saved
	return ViewSettings.new()


func save() -> void:
	var error := ResourceSaver.save(self, SAVE_PATH)
	if error != OK:
		push_warning("Could not save view settings: %s" % error_string(error))
