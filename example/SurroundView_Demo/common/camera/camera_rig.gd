class_name CameraRig
extends RefCounted
## Where the four cameras sit on the car and how each one looks out.
##
## One pinhole camera per entry, in car space: metres, Y up, -Z towards the
## front, origin on the ground under the middle of the car. The mock frames
## were rendered with exactly these numbers. Replace them with the mounting
## and lens calibration of the real cameras.

## Horizontal field of view of every camera, in degrees.
const FOV_DEG := 130.0
const BUMPER_HEIGHT_M := 0.9
const BUMPER_PITCH_DEG := 22.0
const MIRROR_HEIGHT_M := 1.0
const MIRROR_PITCH_DEG := 30.0


## Pose of one camera (SignalEnums.Cam order). The camera looks along -Z of the returned transform.
static func mount(cam: int, car_length_m: float, car_width_m: float) -> Transform3D:
	var half_length := car_length_m * 0.5
	var half_width := car_width_m * 0.5
	match cam:
		SignalEnums.Cam.FRONT:
			return _pose(Vector3(0.0, BUMPER_HEIGHT_M, -half_length - 0.06), 0.0, BUMPER_PITCH_DEG)
		SignalEnums.Cam.REAR:
			return _pose(Vector3(0.0, BUMPER_HEIGHT_M, half_length + 0.06), 180.0, BUMPER_PITCH_DEG)
		SignalEnums.Cam.LEFT:
			return _pose(Vector3(-half_width - 0.1, MIRROR_HEIGHT_M, -0.2), 90.0, MIRROR_PITCH_DEG)
		_:
			return _pose(Vector3(half_width + 0.1, MIRROR_HEIGHT_M, -0.2), -90.0, MIRROR_PITCH_DEG)


static func _pose(origin: Vector3, yaw_deg: float, pitch_deg: float) -> Transform3D:
	return Transform3D(Basis.from_euler(Vector3(deg_to_rad(-pitch_deg), deg_to_rad(yaw_deg), 0.0)), origin)
