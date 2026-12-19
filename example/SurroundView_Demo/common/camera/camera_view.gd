class_name CameraView
extends Control
## Draws one camera feed from SignalHub.Camera, filling the control, with a
## fault state, at the brightness chosen in the settings.
##
## The feed is whatever Texture2D the source put on the hub: a rendered frame
## from the mock player on a desk, an ExternalTexture on Android. Put the view
## inside a rounded panel with clip_children to round its corners.

const NAMES := ["Front", "Rear", "Left", "Right"]

## Camera shown by this view.
@export var cam: SignalEnums.Cam = SignalEnums.Cam.FRONT:
	set(value):
		cam = value
		queue_redraw()

## Flip the image left to right, as a mirror shows it.
@export var mirrored := false:
	set(value):
		mirrored = value
		queue_redraw()

## Which part of the frame stays in view when it is cropped: 0 keeps the left or top, 1 the right or bottom.
@export var focus := Vector2(0.5, 0.5):
	set(value):
		focus = value
		queue_redraw()


func _ready() -> void:
	SignalHub.Camera.FeedChanged.connect(_on_camera_changed)
	SignalHub.Camera.FaultChanged.connect(_on_camera_changed)
	ViewState.settings.changed.connect(queue_redraw)
	resized.connect(queue_redraw)


func _on_camera_changed(index: int, _value: Variant) -> void:
	if index == cam:
		queue_redraw()


func _draw() -> void:
	var area := Rect2(Vector2.ZERO, size)
	draw_rect(area, Color(0.05, 0.06, 0.075))
	var texture: Texture2D = SignalHub.Camera.GetFeed(cam)
	if SignalHub.Camera.GetFault(cam):
		_draw_message("%s camera unavailable" % NAMES[cam], Color(1.0, 0.66, 0.64))
	elif texture == null:
		_draw_message("No signal", Color(0.66, 0.7, 0.75))
	else:
		_draw_cover(texture, area)


func _draw_cover(texture: Texture2D, area: Rect2) -> void:
	var texture_size := texture.get_size()
	if texture_size.x <= 0.0 or texture_size.y <= 0.0:
		return
	var zoom := maxf(area.size.x / texture_size.x, area.size.y / texture_size.y)
	var source_size := area.size / zoom
	var source := Rect2((texture_size - source_size) * focus, source_size)
	if mirrored:
		draw_set_transform(Vector2(area.size.x, 0.0), 0.0, Vector2(-1.0, 1.0))
	var level: float = ViewState.settings.camera_brightness
	draw_texture_rect_region(texture, area, source, Color(level, level, level))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


func _draw_message(text: String, color: Color) -> void:
	var font := get_theme_default_font()
	var font_size := mini(get_theme_default_font_size(), int(size.y * 0.16))
	var text_size := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size)
	if text_size.x > size.x * 0.92:
		return
	var origin := (size - text_size) * 0.5 + Vector2(0.0, font.get_ascent(font_size))
	draw_string(font, origin, text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, color)
