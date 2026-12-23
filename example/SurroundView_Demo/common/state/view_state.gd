extends Node
## Autoload "ViewState": automotive HMI lifecycle state machine.
##
## Manages open/standby state, speed lockout with hysteresis, reverse-exit
## hold timer, early RVC priority, degraded safety status, and runtime settings.

## The surround view opened or closed.
signal open_changed(value: bool)
## Operational HMI mode changed (SignalEnums.HmiMode).
signal mode_changed(mode: int)
## Asks the shell to bring a view to the front, by feature id.
signal view_requested(id: StringName)
## Remaining seconds in reverse-exit hold (0.0 when inactive).
signal hold_changed(remaining_sec: float)
## Toggles the engineering diagnostics HUD.
signal diagnostics_toggled(visible: bool)

## Speed lockout threshold and hysteresis band (prevents flicker around threshold).
const CLOSE_SPEED_KMH := 15.0
const REOPEN_SPEED_KMH := 12.0
## Seconds to hold the camera view open after shifting out of reverse at low speed.
const REVERSE_HOLD_SEC := 4.0

## What the shared vehicle panel offers and what was picked on it.
var panel := PanelState.new()
var settings: ViewSettings = ViewSettings.load_or_default()
var mode: int = SignalEnums.HmiMode.STANDBY
var degraded := false
var degraded_reason := ""
var reverse_hold_remaining := 0.0
var diagnostics_visible := false
var _speed_locked := false

## True while the surround view is on the display. It starts closed and opens in reverse gear.
var open := false:
	set(value):
		if open == value:
			return
		open = value
		open_changed.emit(value)
		_update_mode()


func _ready() -> void:
	SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)
	SignalHub.Vehicle.SpeedChanged.connect(_on_speed_changed)
	SignalHub.Camera.EarlyRvcChanged.connect(_on_early_rvc_changed)
	SignalHub.SystemDegradedChanged.connect(_on_degraded_changed)
	degraded = SignalHub.SystemDegraded
	degraded_reason = SignalHub.DegradedReason
	set_process(false)
	_update_mode()


func _process(delta: float) -> void:
	if reverse_hold_remaining <= 0.0:
		set_process(false)
		return
	reverse_hold_remaining = maxf(0.0, reverse_hold_remaining - delta)
	hold_changed.emit(reverse_hold_remaining)
	if reverse_hold_remaining <= 0.0:
		set_process(false)
		if not _reversing():
			open = false
		_update_mode()


## False while the vehicle is speed-locked (with hysteresis) for manual open.
func can_open() -> bool:
	return _reversing() or not _speed_locked


## Opens the view, from a hard key or the standby button. Returns false when refused.
func open_view() -> bool:
	if not can_open():
		return false
	_cancel_hold()
	open = true
	return true


func close_view() -> void:
	_cancel_hold()
	open = false


func toggle_diagnostics() -> void:
	diagnostics_visible = not diagnostics_visible
	diagnostics_toggled.emit(diagnostics_visible)


func _cancel_hold() -> void:
	if reverse_hold_remaining > 0.0:
		reverse_hold_remaining = 0.0
		set_process(false)
		hold_changed.emit(0.0)


func _update_mode() -> void:
	var next: int = SignalEnums.HmiMode.STANDBY
	if SignalHub.Camera.EarlyRvc:
		next = SignalEnums.HmiMode.EARLY_RVC
	elif open:
		if degraded:
			next = SignalEnums.HmiMode.DEGRADED
		elif reverse_hold_remaining > 0.0:
			next = SignalEnums.HmiMode.REVERSE_HOLD
		else:
			next = SignalEnums.HmiMode.OPEN
	if next != mode:
		mode = next
		mode_changed.emit(mode)


func _on_early_rvc_changed(_value: bool) -> void:
	_update_mode()


func _on_degraded_changed(is_degraded: bool, reason: String) -> void:
	var prev_mode := mode
	var reason_changed := degraded_reason != reason
	degraded = is_degraded
	degraded_reason = reason
	_update_mode()
	if reason_changed and mode == prev_mode:
		mode_changed.emit(mode)


func _reversing() -> bool:
	return SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE


## Reverse gear opens the view on the rear camera.
func _on_gear_changed(value: SignalEnums.Gear) -> void:
	if value == SignalEnums.Gear.REVERSE:
		_cancel_hold()
		open = true
		panel.camera = SignalEnums.Cam.REAR
		view_requested.emit(&"view_2d")
	elif open and not _speed_locked and value != SignalEnums.Gear.PARK:
		reverse_hold_remaining = REVERSE_HOLD_SEC
		set_process(true)
		hold_changed.emit(reverse_hold_remaining)
		_update_mode()
	elif _speed_locked:
		_cancel_hold()
		open = false


## Driving off closes the view with speed hysteresis. It stays open in reverse.
func _on_speed_changed(value: float) -> void:
	if value > CLOSE_SPEED_KMH:
		_speed_locked = true
	elif value <= REOPEN_SPEED_KMH:
		_speed_locked = false
	if _speed_locked and not _reversing():
		_cancel_hold()
		open = false
