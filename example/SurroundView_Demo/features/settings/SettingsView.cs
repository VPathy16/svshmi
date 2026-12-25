using System.Collections.Generic;
using Godot;

/// <summary>
/// Settings: runtime switches, camera brightness, and EOL 4-point calibration launcher. Each check button carries the
/// ViewSettings flag id in its "flag" metadata.
/// </summary>
public partial class SettingsView : Control
{
    private VBoxContainer _list;
    private HSlider _brightness;
    private Label _brightnessVal;
    private Button _openCalBtn;
    private CheckButton _mock;
    private MarginContainer _safe;

    public override void _Ready()
    {
        _list = GetNode<VBoxContainer>("%List");
        _brightness = GetNode<HSlider>("%Brightness");
        _brightnessVal = GetNodeOrNull<Label>("%BrightnessVal");
        _openCalBtn = GetNodeOrNull<Button>("%OpenCalBtn");
        _mock = GetNode<CheckButton>("%MockData");
        _safe = GetNode<MarginContainer>("%Safe");
        foreach (CheckButton button in FlagButtons())
        {
            string flag = button.GetMeta("flag").AsString();
            button.Toggled += (pressed) => OnFlagToggled(pressed, flag);
        }
        _brightness.MinValue = ViewSettings.BrightnessMin;
        _brightness.MaxValue = ViewSettings.BrightnessMax;
        _brightness.ValueChanged += OnBrightnessChanged;
        _brightness.DragEnded += OnBrightnessDragEnded;
        if (_openCalBtn != null) _openCalBtn.Pressed += OnOpenCalPressed;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed += Refresh;
        Refresh();
        _mock.SetPressedNoSignal(MockPlayer.Instance?.Enabled ?? false);
        _mock.Toggled += OnMockToggled;
        VisibilityChanged += ClaimPanel;
        ClaimPanel();
    }

    public override void _ExitTree()
    {
        if (_openCalBtn != null) _openCalBtn.Pressed -= OnOpenCalPressed;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed -= Refresh;
        VisibilityChanged -= ClaimPanel;
    }

    private void ClaimPanel()
    {
        if (IsVisibleInTree())
            ViewState.Instance.Panel.Buttons = PanelState.ButtonMode.None;
    }

    /// <summary>Called by the shell with the room its floating dock takes from each edge of this view, in pixels.</summary>
    public void SetSafeMargins(int left, int top, int right, int bottom)
    {
        _safe.AddThemeConstantOverride("margin_left", left);
        _safe.AddThemeConstantOverride("margin_top", top);
        _safe.AddThemeConstantOverride("margin_right", right);
        _safe.AddThemeConstantOverride("margin_bottom", bottom);
    }

    private List<CheckButton> FlagButtons()
    {
        var buttons = new List<CheckButton>();
        foreach (Node child in _list.GetChildren())
        {
            if (child is CheckButton cb && cb.HasMeta("flag"))
                buttons.Add(cb);
        }
        return buttons;
    }

    private void Refresh()
    {
        ViewSettings settings = ViewState.Instance?.Settings;
        if (settings == null) return;
        foreach (CheckButton button in FlagButtons())
            button.SetPressedNoSignal(settings.GetFlag(button.GetMeta("flag").AsString()));
        _brightness.SetValueNoSignal(settings.CameraBrightness);
        if (_brightnessVal != null) _brightnessVal.Text = $"{Mathf.RoundToInt(settings.CameraBrightness * 100.0f)}%";
    }

    private static void OnFlagToggled(bool pressed, string flag)
    {
        ViewSettings settings = ViewState.Instance?.Settings;
        if (settings == null) return;
        settings.SetFlag(flag, pressed);
        settings.Save();
    }

    private void OnBrightnessChanged(double value)
    {
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.CameraBrightness = (float)value;
        if (_brightnessVal != null) _brightnessVal.Text = $"{Mathf.RoundToInt((float)value * 100.0f)}%";
    }

    private static void OnBrightnessDragEnded(bool _valueChanged)
    {
        ViewState.Instance?.Settings?.Save();
    }

    private static void OnOpenCalPressed()
    {
        ViewState.Instance?.SetServiceCalibrationOpen(true);
    }

    private static void OnMockToggled(bool pressed)
    {
        if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = pressed;
    }
}
