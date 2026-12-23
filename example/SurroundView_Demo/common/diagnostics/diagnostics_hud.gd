extends PanelContainer
## Engineering Diagnostics HUD (toggle with F12 or ViewState.toggle_diagnostics()).
##
## Displays live FPS, frame time, HMI state machine mode, camera pipeline health,
## signal freshness, and recent fault ring-buffer entries.

const MODE_NAMES := ["STANDBY", "OPEN", "REVERSE_HOLD", "EARLY_RVC", "DEGRADED"]

@onready var _body: Label = %DiagBody

var _accum := 0.0


func _ready() -> void:
	visible = ViewState.diagnostics_visible
	ViewState.diagnostics_toggled.connect(func(v: bool) -> void: visible = v)


func _process(delta: float) -> void:
	if not visible:
		return
	_accum += delta
	if _accum < 0.25:
		return
	_accum = 0.0
	var fps := Engine.get_frames_per_second()
	var frame_ms := (1000.0 / maxf(1.0, float(fps)))
	var mode_name: String = MODE_NAMES[clampi(ViewState.mode, 0, MODE_NAMES.size() - 1)]
	var lines: PackedStringArray = [
		"SVS HMI DIAGNOSTICS  |  FPS: %d (%.1f ms)" % [fps, frame_ms],
		"Mode: %s  |  Degraded: %s" % [mode_name, "YES" if ViewState.degraded else "NO"],
		"Pipeline: %s" % (CameraPipeline.active_backend if has_node("/root/CameraPipeline") else "n/a"),
	]
	if ViewState.degraded and not ViewState.degraded_reason.is_empty():
		lines.append("Alert: %s" % ViewState.degraded_reason)
	var history: PackedStringArray = SignalHub.GetFaultHistory()
	if history.size() > 0:
		lines.append("Recent Faults (%d):" % history.size())
		var start := maxi(0, history.size() - 4)
		for i in range(start, history.size()):
			lines.append("  " + history[i])
	_body.text = "\n".join(lines)
