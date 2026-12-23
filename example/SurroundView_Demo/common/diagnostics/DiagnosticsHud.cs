using System.Collections.Generic;
using Godot;

/// <summary>
/// Engineering Diagnostics HUD (toggle with F12 or ViewState.Instance.ToggleDiagnostics()).
/// Displays live FPS, frame time, HMI mode, camera pipeline health, and recent faults.
/// </summary>
public partial class DiagnosticsHud : PanelContainer
{
    private static readonly string[] ModeNames = { "STANDBY", "OPEN", "REVERSE_HOLD", "EARLY_RVC", "DEGRADED" };

    private Label _body;
    private double _accum;

    public override void _Ready()
    {
        _body = GetNode<Label>("%DiagBody");
        Visible = ViewState.Instance.DiagnosticsVisible;
        ViewState.Instance.DiagnosticsToggled += OnDiagnosticsToggled;
    }

    public override void _ExitTree()
    {
        if (ViewState.Instance != null)
            ViewState.Instance.DiagnosticsToggled -= OnDiagnosticsToggled;
    }

    private void OnDiagnosticsToggled(bool visible) => Visible = visible;

    public override void _Process(double delta)
    {
        if (!Visible) return;
        _accum += delta;
        if (_accum < 0.25) return;
        _accum = 0.0;
        double fps = Engine.GetFramesPerSecond();
        double frameMs = 1000.0 / Mathf.Max(1.0, fps);
        var vs = ViewState.Instance;
        string modeName = ModeNames[Mathf.Clamp((int)vs.Mode, 0, ModeNames.Length - 1)];
        var lines = new List<string>
        {
            $"SVS HMI DIAGNOSTICS  |  FPS: {(int)fps} ({frameMs:0.0} ms)",
            $"Mode: {modeName}  |  Degraded: {(vs.Degraded ? "YES" : "NO")}",
            $"Pipeline: {CameraPipeline.Instance?.ActiveBackend ?? "n/a"}",
        };
        if (vs.Degraded && !string.IsNullOrEmpty(vs.DegradedReason))
            lines.Add($"Alert: {vs.DegradedReason}");
        string[] history = SignalHub.Instance.GetFaultHistory();
        if (history.Length > 0)
        {
            lines.Add($"Recent Faults ({history.Length}):");
            int start = Mathf.Max(0, history.Length - 4);
            for (int i = start; i < history.Length; i++)
                lines.Add("  " + history[i]);
        }
        _body.Text = string.Join("\n", lines);
    }
}
