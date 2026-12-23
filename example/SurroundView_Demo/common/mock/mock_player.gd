extends Node
## Autoload "MockPlayer": drives SignalHub with a looping timeline and
## rendered camera frames, so every feature scene runs on a desk.
##
## The loop is one short trip: ten seconds reversing out of a bay, the first
## of them on the early rear camera, twenty seconds creeping forward, then
## driving off, which closes the view.
##
## Set MockPlayer.enabled = false once a real source writes to SignalHub.

const LOOP_SECONDS := 36.0
const REVERSE_UNTIL := 10.0
const DRIVE_OFF_FROM := 30.0
const EARLY_RVC_UNTIL := 2.5
## One frame per camera, rendered from a parking scene with the camera model
## the guideline overlay assumes: 1280 x 720, 0.9 m high, pitched 22 degrees down, 130 degrees wide.
const FEEDS := [
	"res://common/mock/feeds/front.jpg",
	"res://common/mock/feeds/rear.jpg",
	"res://common/mock/feeds/left.jpg",
	"res://common/mock/feeds/right.jpg",
]

var enabled := true:
	set(value):
		enabled = value
		set_process(enabled)

var _time := 0.0


func _ready() -> void:
	for cam in SignalEnums.CAM_COUNT:
		if ResourceLoader.exists(FEEDS[cam]):
			SignalHub.Camera.SetFeed(cam, load(FEEDS[cam]) as Texture2D)
	set_process(enabled)


func _process(delta: float) -> void:
	_time = fmod(_time + delta, LOOP_SECONDS)
	SignalHub.Vehicle.Touch()
	var reversing := _time < REVERSE_UNTIL
	SignalHub.Camera.EarlyRvc = _time < EARLY_RVC_UNTIL
	SignalHub.Vehicle.Gear = SignalEnums.Gear.REVERSE if reversing else SignalEnums.Gear.DRIVE
	if reversing:
		SignalHub.Vehicle.Speed = 3.0
	elif _time < DRIVE_OFF_FROM:
		SignalHub.Vehicle.Speed = snappedf(6.0 + 5.0 * sin(_time * 0.8), 0.1)
	else:
		SignalHub.Vehicle.Speed = snappedf(6.0 + (_time - DRIVE_OFF_FROM) * 3.2, 0.1)
	SignalHub.Vehicle.SteeringAngle = snappedf(260.0 * sin(_time * TAU / 8.0), 0.5)
	if _time >= 12.0 and _time < 15.0:
		SignalHub.Vehicle.TurnIndicator = SignalEnums.TurnIndicator.LEFT
	elif _time >= 22.0 and _time < 25.0:
		SignalHub.Vehicle.TurnIndicator = SignalEnums.TurnIndicator.RIGHT
	else:
		SignalHub.Vehicle.TurnIndicator = SignalEnums.TurnIndicator.OFF
	SignalHub.Camera.SetFault(SignalEnums.Cam.LEFT, _time >= 17.5 and _time < 19.5)
	var pipeline := get_node_or_null("/root/CameraPipeline")
	if pipeline != null and pipeline.has_method(&"notify_frame"):
		for cam in SignalEnums.CAM_COUNT:
			if not SignalHub.Camera.GetFault(cam):
				pipeline.call(&"notify_frame", cam)
	for index in SignalEnums.ULTRASONIC_DISTANCE_COUNT:
		SignalHub.Sensor.SetUltrasonicDistance(index, snappedf(1.0 + 0.8 * sin(_time * 0.9 + index * 0.55), 0.05))
	# traffic sweeps in towards each side in turn: 21 m away down to 1 m
	for side in SignalEnums.CROSS_TRAFFIC_DISTANCE_COUNT:
		SignalHub.Sensor.SetCrossTrafficDistance(side, snappedf(maxf(1.0, 11.0 + 10.0 * sin(_time * TAU / 12.0 + side * 1.6)), 0.5))
