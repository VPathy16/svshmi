using Godot;

/// <summary>
/// Autoload "HmiTheme": applies the bundled typeface and theme icons to the project theme at start-up.
/// </summary>
public partial class ThemeFonts : Node
{
    private const string Regular = "res://common/theme/fonts/manrope-500.woff2";
    private const string Bold = "res://common/theme/fonts/manrope-700.woff2";
    private static readonly StringName[] BoldTypes = { "Title", "Clock", "ChipText" };
    private const string Art = "res://common/theme/art/";

    private static readonly (StringName Name, StringName Type, string File)[] Icons =
    {
        ("checked", "CheckButton", "switch_on.svg"),
        ("checked_disabled", "CheckButton", "switch_on.svg"),
        ("checked_mirrored", "CheckButton", "switch_on.svg"),
        ("unchecked", "CheckButton", "switch_off.svg"),
        ("unchecked_disabled", "CheckButton", "switch_off.svg"),
        ("unchecked_mirrored", "CheckButton", "switch_off.svg"),
        ("radio_checked", "PopupMenu", "dot_on.svg"),
        ("radio_unchecked", "PopupMenu", "dot_off.svg"),
        ("arrow", "OptionButton", "chevron.svg"),
        ("grabber", "HSlider", "knob.svg"),
        ("grabber_highlight", "HSlider", "knob.svg"),
        ("grabber_disabled", "HSlider", "knob.svg"),
    };

    public override void _Ready()
    {
        Theme theme = ThemeDB.GetProjectTheme();
        if (theme == null) return;
        if (ResourceLoader.Exists(Regular))
            theme.DefaultFont = GD.Load<Font>(Regular);
        if (ResourceLoader.Exists(Bold))
        {
            Font boldFont = GD.Load<Font>(Bold);
            foreach (StringName type in BoldTypes)
                theme.SetFont("font", type, boldFont);
        }
        foreach (var entry in Icons)
        {
            string path = Art + entry.File;
            if (ResourceLoader.Exists(path))
                theme.SetIcon(entry.Name, entry.Type, GD.Load<Texture2D>(path));
        }
    }
}
