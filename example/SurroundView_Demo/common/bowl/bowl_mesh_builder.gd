class_name BowlMeshBuilder
extends RefCounted
## Builds the surround view bowl: a flat floor that curves up into a wall.
##
## The mesh carries positions only. bowl_projection.gdshader works out, for
## every point of the surface, which cameras see it and what they see there.


## Radii and height in metres. Y is up, -Z is the front of the car.
static func build(floor_radius: float, rim_radius: float, height: float, rings := 28, segments := 72) -> ArrayMesh:
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	for ring in rings + 1:
		for segment in segments + 1:
			surface.add_vertex(_point(TAU * segment / segments, float(ring) / rings, floor_radius, rim_radius, height))
	var row := segments + 1
	for ring in rings:
		for segment in segments:
			var corner := ring * row + segment
			surface.add_index(corner)
			surface.add_index(corner + row)
			surface.add_index(corner + 1)
			surface.add_index(corner + 1)
			surface.add_index(corner + row)
			surface.add_index(corner + row + 1)
	return surface.commit()


## Half of the rings cover the flat floor, the rest climb the wall on a parabola.
static func _point(angle: float, outward: float, floor_radius: float, rim_radius: float, height: float) -> Vector3:
	var radius := floor_radius * minf(outward * 2.0, 1.0)
	var lift := 0.0
	if outward > 0.5:
		var climb := (outward - 0.5) * 2.0
		radius = lerpf(floor_radius, rim_radius, climb)
		lift = height * climb * climb
	return Vector3(cos(angle) * radius, lift, sin(angle) * radius)
