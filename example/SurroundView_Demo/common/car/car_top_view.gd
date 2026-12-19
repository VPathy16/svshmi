class_name CarTopView
extends Control
## The car seen from above, to scale in metres, with sensor arcs on all four
## sides, the field of view of the selected camera and the predicted path.
## The side of a camera with a fault stays blank.

enum Path { NONE, AHEAD, BEHIND, BY_GEAR }

const ACCENT := Color(0.2, 0.58, 1, 1)
const TRACK := Color(0.16, 0.18, 0.22, 1)
const PATH_COLOR := Color(0.2, 0.58, 1, 1)
## Metres from the body to the ring the view angle buttons sit on.
const RING_M := 1.72
## Band colours, nearest first: red, amber, then green while far.
const LEVELS: Array[Color] = [Color(1.0, 0.33, 0.33), Color(1.0, 0.76, 0.26), Color(0.3, 0.86, 0.56), Color(0.3, 0.86, 0.56)]
## Metres from the body to the middle of each band, nearest first.
const BAND_DISTANCES: Array[float] = [0.4, 0.68, 0.96, 1.24]
const BAND_WIDTH_M := 0.17
## Half the angle the bands span on each side, in radians.
const ARC_HALF_ANGLE := 0.96
const GLOW_WIDTHS: Array[float] = [3.0, 1.9, 1.0]
const GLOW_ALPHAS: Array[float] = [0.1, 0.2, 1.0]
## A parking sensor lights the first band whose limit its obstacle is inside, in metres.
const PARKING_LIMITS_M: Array[float] = [0.55, 0.85, 1.15, 1.5]
## Crossing traffic lights the first band whose limit it is inside, in metres.
const TRAFFIC_LIMITS_M: Array[float] = [3.0, 6.0, 10.0, 15.0]

## Top-view artwork of the car, nose up.
@export var car_texture: Texture2D
@export var car_length_m := 4.6
@export var car_width_m := 1.9
@export var wheelbase_m := 2.9
@export var steering_ratio := 15.0
## Metres of ground shown around the car on each side.
@export var margin_m := 2.1
## Camera whose field of view is highlighted (0 front, 1 rear, 2 left, 3 right), or -1 for none.
@export var active_camera := -1:
	set(value):
		active_camera = value
		queue_redraw()
## Where the predicted path is drawn. It bends with the steering angle.
@export var path := Path.NONE:
	set(value):
		path = value
		queue_redraw()


func _ready() -> void:
	resized.connect(queue_redraw)
	ViewState.settings.changed.connect(queue_redraw)
	SignalHub.Vehicle.SteeringAngleChanged.connect(_redraw_on_value)
	SignalHub.Vehicle.GearChanged.connect(_redraw_on_value)
	SignalHub.Camera.FaultChanged.connect(_redraw_on_indexed)
	SignalHub.Sensor.UltrasonicDistanceChanged.connect(_redraw_on_indexed)
	SignalHub.Sensor.CrossTrafficDistanceChanged.connect(_redraw_on_indexed)


func _redraw_on_value(_value: Variant) -> void:
	queue_redraw()


func _redraw_on_indexed(_index: int, _value: Variant) -> void:
	queue_redraw()


## Pixels per metre that fit the car and its margin into this control.
func scale_px() -> float:
	return minf(size.x / (car_width_m + margin_m * 2.0), size.y / (car_length_m + margin_m * 2.0))


## Car coordinates in metres (x to the right, y towards the rear) to pixels.
func to_px(point_m: Vector2) -> Vector2:
	return size * 0.5 + point_m * scale_px()


## Where the button for one view angle sits, in pixels: 0 is ahead of the nose,
## then clockwise in 45 degree steps. The sides sit beyond the arcs, the
## corners in the gaps between them.
func ring_point(index: int) -> Vector2:
	var half := Vector2(car_width_m, car_length_m) * 0.5
	var side := half + Vector2(RING_M, RING_M)
	var corner := half + Vector2(0.75, 0.45)
	var points: Array[Vector2] = [
		Vector2(0.0, -side.y), Vector2(corner.x, -corner.y), Vector2(side.x, 0.0), Vector2(corner.x, corner.y),
		Vector2(0.0, side.y), Vector2(-corner.x, corner.y), Vector2(-side.x, 0.0), Vector2(-corner.x, -corner.y),
	]
	return to_px(points[index])


func _draw() -> void:
	var unit := scale_px()
	var half := Vector2(car_width_m, car_length_m) * 0.5
	if active_camera >= 0 and not SignalHub.Camera.GetFault(active_camera):
		_draw_field_of_view(half)
	_draw_arcs(half)
	if path != Path.NONE and ViewState.settings.top_view_guidelines:
		_draw_path(half)
	if car_texture != null:
		draw_texture_rect(car_texture, Rect2(to_px(-half * 1.06), half * 2.12 * unit), false)


## A soft fan from the camera position, fading out with distance.
func _draw_field_of_view(half: Vector2) -> void:
	var origins: Array[Vector2] = [Vector2(0.0, -half.y), Vector2(0.0, half.y), Vector2(-half.x, -0.2), Vector2(half.x, -0.2)]
	var facings: Array[float] = [-PI * 0.5, PI * 0.5, PI, 0.0]
	var origin := origins[active_camera]
	var facing := facings[active_camera]
	var points := PackedVector2Array([to_px(origin)])
	var colors := PackedColorArray([Color(ACCENT, 0.34)])
	for step in 17:
		var angle := facing - 1.0 + 2.0 * step / 16.0
		points.append(to_px(origin + Vector2(cos(angle), sin(angle)) * margin_m))
		colors.append(Color(ACCENT, 0.0))
	draw_polygon(points, colors)


## Predicted path of both vehicle edges for the current steering angle.
func _draw_path(half: Vector2) -> void:
	var behind := path == Path.BEHIND
	if path == Path.BY_GEAR:
		behind = SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE
	if SignalHub.Camera.GetFault(1 if behind else 0):
		return
	var wheel_angle := deg_to_rad(SignalHub.Vehicle.SteeringAngle / steering_ratio)
	var direction := 1.0 if behind else -1.0
	for side: float in [-1.0, 1.0]:
		var points := PackedVector2Array()
		for step in 15:
			var travelled := margin_m * 0.8 * step / 14.0
			var local := Vector2(side * half.x, travelled)
			if absf(wheel_angle) >= 0.004:
				var radius := wheelbase_m / tan(wheel_angle)
				var swept := travelled / radius
				local = Vector2(-radius + (radius + side * half.x) * cos(swept), (radius + side * half.x) * sin(swept))
			points.append(to_px(Vector2(local.x, direction * (half.y + local.y))))
		for step in points.size() - 1:
			var fade := 1.0 - 0.8 * step / (points.size() - 1)
			draw_line(points[step], points[step + 1], Color(PATH_COLOR, fade), 3.0, true)


## Four bands on every side of the car: front, rear, left, right.
## Crossing traffic lights a whole band: green while far, then amber, then red.
## A parking sensor lights its own slice of a band on the front or rear.
func _draw_arcs(half: Vector2) -> void:
	var unit := scale_px()
	var centres: Array[Vector2] = [Vector2(0.0, 0.25 - half.y), Vector2(0.0, half.y - 0.25), Vector2(0.25 - half.x, 0.0), Vector2(half.x - 0.25, 0.0)]
	var facings: Array[float] = [-PI * 0.5, PI * 0.5, PI, 0.0]
	for side in 4:
		if SignalHub.Camera.GetFault(side):
			continue
		var centre := to_px(centres[side])
		var from := facings[side] - ARC_HALF_ANGLE
		var to := facings[side] + ARC_HALF_ANGLE
		for band in BAND_DISTANCES.size():
			draw_arc(centre, (0.25 + BAND_DISTANCES[band]) * unit, from, to, 40, TRACK, BAND_WIDTH_M * unit, true)
		_light(centre, _band_within(TRAFFIC_LIMITS_M, SignalHub.Sensor.GetCrossTrafficDistance(side)), from, to)
		if side < 2:
			var per_bumper := SignalEnums.ULTRASONIC_DISTANCE_COUNT / 2
			var slice := ARC_HALF_ANGLE * 2.0 / per_bumper
			# sensors run left to right on both bumpers, so the rear arc is walked the other way
			var turn := 1.0 if side == 0 else -1.0
			for slot in per_bumper:
				var start := facings[side] + (slot * slice - ARC_HALF_ANGLE) * turn
				_light(centre, _band_within(PARKING_LIMITS_M, SignalHub.Sensor.GetUltrasonicDistance(side * per_bumper + slot)), start, start + slice * turn)


## Lights part of one band, with a glow. A band of -1 lights nothing.
func _light(centre: Vector2, band: int, from: float, to: float) -> void:
	if band < 0:
		return
	var unit := scale_px()
	for pass_index in GLOW_WIDTHS.size():
		draw_arc(centre, (0.25 + BAND_DISTANCES[band]) * unit, from, to, 24, Color(LEVELS[band], GLOW_ALPHAS[pass_index]), BAND_WIDTH_M * unit * GLOW_WIDTHS[pass_index], true)


## Index of the first band whose limit the distance is inside, or -1 beyond the last.
func _band_within(limits: Array[float], distance_m: float) -> int:
	for band in limits.size():
		if distance_m < limits[band]:
			return band
	return -1
