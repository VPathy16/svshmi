using System.Collections.Generic;
using Godot;

/// <summary>
/// Fails when a feature reaches into another feature or into the shell:
///   godot --headless --path . --script tools/CheckDependencies.cs
/// A feature may reference its own folder and res://common only. Run this in CI.
/// </summary>
public partial class CheckDependencies : SceneTree
{
    private static readonly HashSet<string> TextTypes = new() { "cs", "tscn", "tres", "gdshader" };

    public override void _Initialize()
    {
        int violations = 0;
        string[] features = DirAccess.GetDirectoriesAt("res://features");
        foreach (string feature in features)
        {
            var files = new List<string>();
            Collect($"res://features/{feature}", files);
            foreach (string file in files)
            {
                if (!TextTypes.Contains(file.GetExtension())) continue;
                string text = FileAccess.GetFileAsString(file);
                foreach (string other in features)
                {
                    if (other != feature && text.Contains($"res://features/{other}/"))
                    {
                        GD.PrintErr($"{file} references feature {other}");
                        violations++;
                    }
                }
                if (text.Contains("res://shell/"))
                {
                    GD.PrintErr($"{file} references the shell");
                    violations++;
                }
            }
        }
        GD.Print($"Dependency check: {violations} violation(s) across {features.Length} feature(s)");
        Quit(violations > 0 ? 1 : 0);
    }

    private static void Collect(string dir, List<string> found)
    {
        foreach (string file in DirAccess.GetFilesAt(dir))
            found.Add(dir.PathJoin(file));
        foreach (string child in DirAccess.GetDirectoriesAt(dir))
            Collect(dir.PathJoin(child), found);
    }
}
