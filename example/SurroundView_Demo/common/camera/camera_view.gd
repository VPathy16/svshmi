class_name CameraView
extends Control
## Draws one camera feed from SignalHub.Camera, filling the control, with an
## automotive high-contrast fault state and runtime brightness control.
##
## The feed is whatever Texture2D the source put on the hub: a rendered frame
## from the mock player on a desk, an ExternalTexture on Android, or a Linux
## V4L2/DMABuf texture. Put inside a rounded panel with clip_children.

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
		_draw_fault_card("%s camera unavailable" % NAMES[cam], "Check surroundings directly", Color(0.95, 0.34, 0.32))
	elif texture == null:
		_draw_fault_card("%s camera: no video signal" % NAMES[cam], "Waiting for camera stream", Color(0.9, 0.68, 0.24))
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


func _draw_fault_card(title: String, subtitle: String, accent: Color) -> void:
	var font := get_theme_default_font()
	var title_size := maxi(13, mini(get_theme_default_font_size(), int(size.y * 0.14)))
	var sub_size := maxi(11, int(title_size * 0.72))
	var t_dim := font.get_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, -1, title_size)
	if t_dim.x > size.x * 0.9:
		return
	var center := size * 0.5
	var tri_r := clampf(size.y * 0.07, 10.0, 22.0)
	if size.y >= 110.0:
		var top_y := center.y - title_size * 1.4
		var pts := PackedVector2Array([
			Vector2(center.x, top_y - tri_r),
			Vector2(center.x - tri_r * 1.05, top_y + tri_r * 0.8),
			Vector2(center.x + tri_r * 1.05, top_y + tri_r * 0.8),
		])
		draw_colored_polygon(pts, Color(accent, 0.2))
		draw_polyline(PackedVector2Array([pts[0], pts[1], pts[2], pts[0]]), accent, 2.0, true)
	var t_origin := Vector2(center.x - t_dim.x * 0.5, center.y + font.get_ascent(title_size) * 0.35)
	draw_string(font, t_origin, title, HORIZONTAL_ALIGNMENT_LEFT, -1, title_size, Color(0.97, 0.95, 0.95))
	if size.y >= 110.0:
		var s_dim := font.get_string_size(subtitle, HORIZONTAL_ALIGNMENT_LEFT, -1, sub_size)
		if s_dim.x <= size.x * 0.9:
			var s_origin := Vector2(center.x - s_dim.x * 0.5, t_origin.y + sub_size * 1.45)
			draw_string(font, s_origin, subtitle, HORIZONTAL_ALIGNMENT_LEFT, -1, sub_size, Color(0.68, 0.73, 0.8))
