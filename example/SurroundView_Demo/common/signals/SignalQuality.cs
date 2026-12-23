/// <summary>
/// Signal validity state shared by every signal group and SignalHub watchdog.
/// Same order as SignalEnums.SignalQuality in GDScript.
/// </summary>
public enum SignalQuality
{
    Valid = 0,
    Stale = 1,
    Fault = 2,
    NotAvailable = 3,
}
