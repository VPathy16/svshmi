extends Node
## Autoload "ViewState": what the HMI decides for itself. What the vehicle
## reports lives on SignalHub, in C#.
##
## Holds the state of the shared vehicle panel, the settings, and whether the
## surround view is open. A platform bridge listens to open_changed to show and
## hide the window, and calls open_view() from a hard key.

## The surround view opened or closed.
signal open_changed(value: bool)
## Asks the shell to bring a view to the front, by feature id.
signal view_requested(id: StringName)

## Above this speed the view closes, and cannot be opened by hand.
const CLOSE_SPEED_KMH := 15.0

## What the shared vehicle panel offers and what was picked on it.
var panel := PanelState.new()
var settings: ViewSettings = ViewSettings.load_or_default()

## True while the surround view is on the display. It starts closed and opens in reverse gear.
var open := false:
	set(value):
		if open == value:
			return
		open = value
		open_changed.emit(value)


func _ready() -> void:
	SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)
	SignalHub.Vehicle.SpeedChanged.connect(_on_speed_changed)


## False while the vehicle is too fast for the view to be opened by hand.
func can_open() -> bool:
	return _reversing() or SignalHub.Vehicle.Speed <= CLOSE_SPEED_KMH


## Opens the view, from a hard key or the standby button. Returns false when it is refused.
func open_view() -> bool:
	if not can_open():
		return false
	open = true
	return true


func close_view() -> void:
	open = false


func _reversing() -> bool:
	return SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE


## Reverse gear opens the view on the rear camera.
func _on_gear_changed(value: SignalEnums.Gear) -> void:
	if value == SignalEnums.Gear.REVERSE:
		open = true
		panel.camera = SignalEnums.Cam.REAR
		view_requested.emit(&"view_2d")
	elif SignalHub.Vehicle.Speed > CLOSE_SPEED_KMH:
		open = false


## Driving off closes the view. It stays open in reverse.
func _on_speed_changed(value: float) -> void:
	if value > CLOSE_SPEED_KMH and not _reversing():
		open = false
