class_name CarMeshBuilder
extends RefCounted
## Builds a smooth car body by lofting cross-sections along the vehicle length.
##
## One surface, coloured per vertex: paint, glass and lamps. Use a material with
## vertex colours as albedo. Swap this for the real vehicle model when one is
## available; the scenes only need a mesh.

const GLASS := Color(0.07, 0.085, 0.1)
const HEADLAMP := Color(0.96, 0.97, 1.0)
const TAILLAMP := Color(0.72, 0.07, 0.07)
const STATIONS := 36


## Length, width and height in metres. Y is up, -Z is the front of the car.
static func build(length: float, width: float, paint: Color, height := 1.44) -> ArrayMesh:
	var rings: Array[PackedVector3Array] = []
	for station in STATIONS + 1:
		rings.append(_ring(float(station) / STATIONS, length, width, height))
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	surface.set_smooth_group(0)
	var count := rings[0].size()
	for station in STATIONS:
		var t := (station + 0.5) / STATIONS
		for point in count - 1:
			surface.set_color(_colour(t, point, count, paint))
			var a := rings[station][point]
			var b := rings[station][point + 1]
			var c := rings[station + 1][point + 1]
			var d := rings[station + 1][point]
			for corner: Vector3 in [a, b, c, a, c, d]:
				surface.add_vertex(corner)
	for end: int in [0, STATIONS]:
		var ring := rings[end]
		var centre := Vector3.ZERO
		for corner in ring:
			centre += corner
		centre /= ring.size()
		surface.set_color(paint)
		for point in count - 1:
			var first := ring[point]
			var second := ring[point + 1]
			for corner: Vector3 in ([centre, second, first] if end == 0 else [centre, first, second]):
				surface.add_vertex(corner)
	surface.generate_normals()
	return surface.commit()


## Cross-section at t (0 front, 1 rear), from the left sill over the roof to the right sill.
static func _ring(t: float, length: float, width: float, height: float) -> PackedVector3Array:
	var z := (t - 0.5) * length
	var from_end := minf(t, 1.0 - t)
	var ease := sqrt(1.0 - pow(1.0 - minf(from_end / 0.07, 1.0), 2.0))
	var half := width * 0.5 * (1.0 - 0.12 * pow(absf(2.0 * t - 1.0), 3.0)) * lerpf(0.62, 1.0, ease)
	var sill := 0.2 + 0.1 * pow(absf(2.0 * t - 1.0), 6.0)
	var belt := lerpf(0.7, 0.93, smoothstep(0.0, 0.3, t)) if t < 0.5 else lerpf(0.96, 0.86, smoothstep(0.86, 1.0, t))
	var middle := (sill + belt) * 0.5
	sill = lerpf(middle - 0.12, sill, ease)
	belt = lerpf(middle + 0.14, belt, ease)
	var cabin := smoothstep(0.25, 0.41, t) * (1.0 - smoothstep(0.66, 0.9, t))
	var roof := lerpf(belt + 0.03, height, cabin)
	var roof_half := lerpf(half * 0.78, half * 0.7, cabin)
	var ring := PackedVector3Array()
	var left := [
		Vector2(-half * 0.84, sill), Vector2(-half, sill + 0.16), Vector2(-half, lerpf(sill + 0.16, belt, 0.7)),
		Vector2(-half * 0.96, belt), Vector2(-roof_half, roof), Vector2(-roof_half * 0.5, roof + 0.035 * cabin + 0.012),
	]
	for point: Vector2 in left:
		ring.append(Vector3(point.x, point.y, z))
	ring.append(Vector3(0.0, roof + 0.045 * cabin + 0.018, z))
	for index in range(left.size() - 1, -1, -1):
		var point: Vector2 = left[index]
		ring.append(Vector3(-point.x, point.y, z))
	return ring


static func _colour(t: float, point: int, count: int, paint: Color) -> Color:
	var mirrored := mini(point, count - 2 - point)
	if mirrored == 3 and t > 0.3 and t < 0.86:
		return GLASS
	if mirrored >= 4 and ((t > 0.27 and t < 0.41) or (t > 0.68 and t < 0.88)):
		return GLASS
	if mirrored == 2 and t < 0.05:
		return HEADLAMP
	if mirrored == 2 and t > 0.95:
		return TAILLAMP
	return paint
