class_name SignalEnums
extends Object
## Names for the enum values and array sizes of the C# signal classes.
##
## GDScript cannot see C# enums or constants, so the generator writes this
## mirror from the same catalog as the classes in this folder. A signal class
## hands an enum to GDScript as its number; these names read it back.
## Change both together.

## Signal validity state. Same order as the C# enum SignalQuality.
enum SignalQuality { VALID, STALE, FAULT, NOT_AVAILABLE }

## Automotive HMI operational state machine.
enum HmiMode { STANDBY, OPEN, REVERSE_HOLD, EARLY_RVC, DEGRADED }

## Selected gear. Same order as the C# enum Gear.
enum Gear { PARK, REVERSE, NEUTRAL, DRIVE }

## Turn indicator state. Same order as the C# enum TurnIndicator.
enum TurnIndicator { OFF, LEFT, RIGHT }

## The four surround cameras. Same order as the C# enum Cam.
enum Cam { FRONT, REAR, LEFT, RIGHT }
const CAM_COUNT := 4

## Size of SensorSignals.UltrasonicDistance.
const ULTRASONIC_DISTANCE_COUNT := 12

## Size of SensorSignals.CrossTrafficDistance.
const CROSS_TRAFFIC_DISTANCE_COUNT := 4
