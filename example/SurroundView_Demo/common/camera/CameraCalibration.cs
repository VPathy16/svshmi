using System.Collections.Generic;
using Godot;

/// <summary>6-DoF extrinsic and Kannala-Brandt fisheye intrinsic calibration profile for a surround camera.</summary>
public sealed class CameraCalProfile
{
    public float HeightM { get; set; }
    public float PitchDeg { get; set; }
    public float FovDeg { get; set; }
    public float OutsetM { get; set; }
    public float AheadM { get; set; }
    public float K1 { get; set; }
    public float K2 { get; set; }
    public float RollDeg { get; set; }
    public float YawOffsetDeg { get; set; }
    public float PrincipalX { get; set; }
    public float PrincipalY { get; set; }

    public CameraCalProfile(
        float heightM,
        float pitchDeg,
        float fovDeg,
        float outsetM,
        float aheadM,
        float k1,
        float k2 = 0.0f,
        float rollDeg = 0.0f,
        float yawOffsetDeg = 0.0f,
        float principalX = 0.0f,
        float principalY = 0.0f)
    {
        HeightM = heightM;
        PitchDeg = pitchDeg;
        FovDeg = fovDeg;
        OutsetM = outsetM;
        AheadM = aheadM;
        K1 = k1;
        K2 = k2;
        RollDeg = rollDeg;
        YawOffsetDeg = yawOffsetDeg;
        PrincipalX = principalX;
        PrincipalY = principalY;
    }
}

/// <summary>
/// Per-camera extrinsic and intrinsic calibration loader.
/// Defaults are baked from the builder spec; optional runtime overrides live at user://camera_calibration.json.
/// </summary>
public static class CameraCalibration
{
    public const string BundledPath = "res://common/camera/calibration.json";
    public const string OverridePath = "user://camera_calibration.json";
    public const bool AllowOverride = true;
    public const float Aspect = 1.7778f;

    private static readonly string[] Keys = { "front", "rear", "left", "right" };
    private static Dictionary<string, CameraCalProfile> _cache;

    public static Dictionary<string, CameraCalProfile> Defaults() => new()
    {
        ["front"] = new CameraCalProfile(0.88f, 26.0f, 138.0f, 0.06f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f),
        ["rear"] = new CameraCalProfile(0.88f, 26.0f, 138.0f, 0.06f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f),
        ["left"] = new CameraCalProfile(1.05f, 36.0f, 142.0f, 0.1f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f),
        ["right"] = new CameraCalProfile(1.05f, 36.0f, 142.0f, 0.1f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f),
    };

    public static CameraCalProfile GetCamera(Cam cam) => GetCamera((int)cam);

    public static CameraCalProfile GetCamera(int cam)
    {
        if (_cache == null) Reload();
        string key = Keys[Mathf.Clamp(cam, 0, 3)];
        return _cache.TryGetValue(key, out var profile) ? profile : Defaults()[key];
    }

    public static void Reload()
    {
        _cache = Defaults();
        MergeFile(BundledPath);
        if (AllowOverride) MergeFile(OverridePath);
    }

    private static void MergeFile(string path)
    {
        if (!FileAccess.FileExists(path)) return;
        Variant parsed = Json.ParseString(FileAccess.GetFileAsString(path));
        if (parsed.VariantType != Variant.Type.Dictionary) return;
        var root = parsed.AsGodotDictionary();
        if (!root.TryGetValue("cameras", out Variant camsVar) || camsVar.VariantType != Variant.Type.Dictionary) return;
        var cams = camsVar.AsGodotDictionary();
        foreach (string key in Keys)
        {
            if (!cams.TryGetValue(key, out Variant entryVar) || entryVar.VariantType != Variant.Type.Dictionary) continue;
            var d = entryVar.AsGodotDictionary();
            var p = _cache[key];
            if (TryFloat(d, "height_m", out float h)) p.HeightM = h;
            if (TryFloat(d, "pitch_deg", out float pitch)) p.PitchDeg = pitch;
            if (TryFloat(d, "fov_deg", out float fov)) p.FovDeg = fov;
            if (TryFloat(d, "outset_m", out float outset)) p.OutsetM = outset;
            if (TryFloat(d, "ahead_m", out float ahead)) p.AheadM = ahead;
            if (TryFloat(d, "k1", out float k1)) p.K1 = k1;
            if (TryFloat(d, "k2", out float k2)) p.K2 = k2;
            if (TryFloat(d, "roll_deg", out float roll)) p.RollDeg = roll;
            if (TryFloat(d, "yaw_offset_deg", out float yawOff)) p.YawOffsetDeg = yawOff;
            if (TryFloat(d, "cx", out float cx)) p.PrincipalX = cx;
            if (TryFloat(d, "cy", out float cy)) p.PrincipalY = cy;
        }
    }

    private static bool TryFloat(Godot.Collections.Dictionary d, string key, out float value)
    {
        if (d.TryGetValue(key, out Variant v) && (v.VariantType == Variant.Type.Float || v.VariantType == Variant.Type.Int))
        {
            value = v.AsSingle();
            return true;
        }
        value = 0.0f;
        return false;
    }
}
