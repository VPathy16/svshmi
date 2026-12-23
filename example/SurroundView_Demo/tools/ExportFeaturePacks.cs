using System.Collections.Generic;
using Godot;

/// <summary>
/// Packs each listed feature folder into its own .pck:
///   godot --headless --path . --script tools/ExportFeaturePacks.cs
/// Output: build/packs/&lt;feature&gt;.pck.
/// </summary>
public partial class ExportFeaturePacks : SceneTree
{
    private static readonly string[] Features = { "view_2d", "view_3d", "around_mirror", "blind_mirror" };
    private const string OutDir = "res://build/packs";

    public override void _Initialize()
    {
        bool failed = false;
        DirAccess.MakeDirRecursiveAbsolute(ProjectSettings.GlobalizePath(OutDir));
        foreach (string feature in Features)
        {
            var files = new List<string>();
            Collect($"res://features/{feature}", files);
            string target = ProjectSettings.GlobalizePath($"{OutDir}/{feature}.pck");
            var packer = new PckPacker();
            if (packer.PckStart(target) != Error.Ok)
            {
                GD.PrintErr($"Could not start {target}");
                failed = true;
                continue;
            }
            foreach (string file in files)
                packer.AddFile(file, file);
            if (packer.Flush() != Error.Ok)
            {
                GD.PrintErr($"Could not write {target}");
                failed = true;
                continue;
            }
            GD.Print($"{feature}: {files.Count} files -> {target}");
        }
        Quit(failed ? 1 : 0);
    }

    private static void Collect(string dir, List<string> found)
    {
        foreach (string file in DirAccess.GetFilesAt(dir))
        {
            if (!file.EndsWith(".import"))
                found.Add(dir.PathJoin(file));
        }
        foreach (string child in DirAccess.GetDirectoriesAt(dir))
            Collect(dir.PathJoin(child), found);
    }
}
