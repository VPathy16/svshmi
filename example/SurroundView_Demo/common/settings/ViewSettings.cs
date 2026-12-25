using Godot;

/// <summary>
/// What the driver can change at runtime. Saved to user://.
/// Features read these values and redraw on the Changed event.
/// </summary>
[GlobalClass]
public partial class ViewSettings : Resource
{
    public const string SavePath = "user://view_settings.tres";
    public const float BrightnessMin = 0.6f;
    public const float BrightnessMax = 1.4f;

    private bool _staticGuidelines = true;
    [Export]
    public bool StaticGuidelines
    {
        get => _staticGuidelines;
        set
        {
            if (_staticGuidelines == value) return;
            _staticGuidelines = value;
            EmitChanged();
        }
    }

    private bool _dynamicGuidelines = true;
    [Export]
    public bool DynamicGuidelines
    {
        get => _dynamicGuidelines;
        set
        {
            if (_dynamicGuidelines == value) return;
            _dynamicGuidelines = value;
            EmitChanged();
        }
    }

    private bool _topViewGuidelines = true;
    [Export]
    public bool TopViewGuidelines
    {
        get => _topViewGuidelines;
        set
        {
            if (_topViewGuidelines == value) return;
            _topViewGuidelines = value;
            EmitChanged();
        }
    }

    private bool _guidelines3d = true;
    [Export]
    public bool Guidelines3d
    {
        get => _guidelines3d;
        set
        {
            if (_guidelines3d == value) return;
            _guidelines3d = value;
            EmitChanged();
        }
    }

    private bool _curbView = false;
    [Export]
    public bool CurbView
    {
        get => _curbView;
        set
        {
            if (_curbView == value) return;
            _curbView = value;
            if (value && _opticsMode != 2) _opticsMode = 2;
            else if (!value && _opticsMode == 2) _opticsMode = 0;
            EmitChanged();
        }
    }

    private bool _transparentChassis = false;
    [Export]
    public bool TransparentChassis
    {
        get => _transparentChassis;
        set
        {
            if (_transparentChassis == value) return;
            _transparentChassis = value;
            EmitChanged();
        }
    }

    private bool _liveBevStitch = false;
    [Export]
    public bool LiveBevStitch
    {
        get => _liveBevStitch;
        set
        {
            if (_liveBevStitch == value) return;
            _liveBevStitch = value;
            EmitChanged();
        }
    }

    private bool _photometricBalance = true;
    [Export]
    public bool PhotometricBalance
    {
        get => _photometricBalance;
        set
        {
            if (_photometricBalance == value) return;
            _photometricBalance = value;
            EmitChanged();
        }
    }

    private bool _apaAssist = false;
    [Export]
    public bool ApaAssist
    {
        get => _apaAssist;
        set
        {
            if (_apaAssist == value) return;
            _apaAssist = value;
            EmitChanged();
        }
    }

    private bool _modAlerts = true;
    [Export]
    public bool ModAlerts
    {
        get => _modAlerts;
        set
        {
            if (_modAlerts == value) return;
            _modAlerts = value;
            EmitChanged();
        }
    }

    private int _opticsMode;
    /// <summary>2D optical lens mode: 0 = Dewarped Normal, 1 = 180-deg Panorama, 2 = Curb Dual-Wheel Split, 3 = Trailer Hitch Zoom.</summary>
    [Export(PropertyHint.Range, "0,3,1")]
    public int OpticsMode
    {
        get => _opticsMode;
        set
        {
            int clamped = Mathf.Clamp(value, 0, 3);
            if (_opticsMode == clamped) return;
            _opticsMode = clamped;
            _curbView = clamped == 2;
            EmitChanged();
        }
    }

    private bool _nightMode = true;
    /// <summary>Runtime Day / Night cockpit theme state (syncable from vehicle ambient light sensor).</summary>
    [Export]
    public bool NightMode
    {
        get => _nightMode;
        set
        {
            if (_nightMode == value) return;
            _nightMode = value;
            EmitChanged();
        }
    }

    private float _cameraBrightness = 1.0f;
    /// <summary>Brightness of every camera image. 1 shows it as delivered.</summary>
    [Export(PropertyHint.Range, "0.6,1.4,0.05")]
    public float CameraBrightness
    {
        get => _cameraBrightness;
        set
        {
            value = Mathf.Clamp(value, BrightnessMin, BrightnessMax);
            if (Mathf.IsEqualApprox(_cameraBrightness, value)) return;
            _cameraBrightness = value;
            EmitChanged();
        }
    }

    public bool GetFlag(string id) => id switch
    {
        "static_guidelines" => StaticGuidelines,
        "dynamic_guidelines" => DynamicGuidelines,
        "top_view_guidelines" => TopViewGuidelines,
        "guidelines_3d" => Guidelines3d,
        "curb_view" => CurbView,
        "transparent_chassis" => TransparentChassis,
        "live_bev_stitch" => LiveBevStitch,
        "photometric_balance" => PhotometricBalance,
        "apa_assist" => ApaAssist,
        "mod_alerts" => ModAlerts,
        _ => false,
    };

    public void SetFlag(string id, bool value)
    {
        switch (id)
        {
            case "static_guidelines": StaticGuidelines = value; break;
            case "dynamic_guidelines": DynamicGuidelines = value; break;
            case "top_view_guidelines": TopViewGuidelines = value; break;
            case "guidelines_3d": Guidelines3d = value; break;
            case "curb_view": CurbView = value; break;
            case "transparent_chassis": TransparentChassis = value; break;
            case "live_bev_stitch": LiveBevStitch = value; break;
            case "photometric_balance": PhotometricBalance = value; break;
            case "apa_assist": ApaAssist = value; break;
            case "mod_alerts": ModAlerts = value; break;
        }
    }

    public static ViewSettings LoadOrDefault()
    {
        if (ResourceLoader.Exists(SavePath))
        {
            if (ResourceLoader.Load(SavePath) is ViewSettings saved) return saved;
        }
        return new ViewSettings();
    }

    public void Save()
    {
        Error error = ResourceSaver.Save(this, SavePath);
        if (error != Error.Ok)
        {
            GD.PushWarning($"Could not save view settings: {error}");
        }
    }
}
