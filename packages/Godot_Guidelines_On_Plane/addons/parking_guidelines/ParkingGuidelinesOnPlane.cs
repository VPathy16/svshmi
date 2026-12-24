using Godot;

/// <summary>
/// Standalone, zero-dependency C# controller for parking_guidelines_plane.gdshader on a subdivided PlaneMesh.
/// Includes Fisheye Lens Vertex Warp + Local Plane Curvature Trim so you can match any distorted
/// fisheye reference/video image plane WITHOUT modifying the image plane itself.
/// </summary>
[Tool]
[GlobalClass]
public partial class ParkingGuidelinesOnPlane : MeshInstance3D
{
    private static readonly Shader DefaultShader = GD.Load<Shader>("res://addons/parking_guidelines/parking_guidelines_plane.gdshader");

    private float _steeringAngleDeg;
    private bool _reverseDirection;
    private bool _showStatic = true;
    private bool _showDynamic = true;
    private bool _showPlane = true;
    private bool _showGrid = true;
    private float _luxuryGlow = 0.85f;

    private bool _fisheyeEnabled;
    private float _fisheyeEquidistant = 0.65f;
    private float _fisheyeK1 = -0.18f;
    private float _fisheyeK2 = 0.03f;
    private Vector2 _fisheyePrincipalOffset = Vector2.Zero;
    private float _fisheyeVerticalScale = 1.0f;

    private float _planeBarrelBow;
    private float _planeCrossbarCurve;
    private float _planeFarTaper;

    private float _trackWidthM = 1.9f;
    private float _wheelbaseM = 2.9f;
    private float _steeringRatio = 15.0f;
    private float _guidelineLengthM = 3.0f;
    private float _originOffsetZM = 1.4f;
    private float _railWidthM = 0.082f;
    private Vector2 _planeSize = new(10.0f, 10.0f);
    private int _planeSubdivisions = 64;

    private Color _planeColor = new(0.035f, 0.044f, 0.062f, 0.95f);
    private Color _nearZoneColor = new(0.98f, 0.28f, 0.30f, 0.96f);
    private Color _midZoneColor = new(0.96f, 0.75f, 0.26f, 0.96f);
    private Color _farZoneColor = new(0.22f, 0.88f, 0.58f, 0.96f);
    private Color _dynamicPathColor = new(0.29f, 0.66f, 0.99f, 1.00f);

    private ShaderMaterial _shaderMaterial;
    private PlaneMesh _planeMesh;

    [ExportGroup("Live Controls")]
    [Export(PropertyHint.Range, "-540.0,540.0,1.0,suffix:°")]
    public float SteeringAngleDeg
    {
        get => _steeringAngleDeg;
        set { _steeringAngleDeg = Mathf.Clamp(value, -540.0f, 540.0f); SyncUniforms(); }
    }

    [Export]
    public bool ReverseDirection
    {
        get => _reverseDirection;
        set { _reverseDirection = value; SyncUniforms(); }
    }

    [Export]
    public bool ShowStaticGuidelines
    {
        get => _showStatic;
        set { _showStatic = value; SyncUniforms(); }
    }

    [Export]
    public bool ShowDynamicGuidelines
    {
        get => _showDynamic;
        set { _showDynamic = value; SyncUniforms(); }
    }

    [Export]
    public bool ShowGroundPlane
    {
        get => _showPlane;
        set { _showPlane = value; SyncUniforms(); }
    }

    [Export]
    public bool ShowMeterGrid
    {
        get => _showGrid;
        set { _showGrid = value; SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "0.0,1.5,0.05")]
    public float LuxuryGlow
    {
        get => _luxuryGlow;
        set { _luxuryGlow = Mathf.Clamp(value, 0.0f, 1.5f); SyncUniforms(); }
    }

    [ExportGroup("Fisheye Distortion (Untouched Image Plane)")]
    [Export]
    public bool FisheyeEnabled
    {
        get => _fisheyeEnabled;
        set { _fisheyeEnabled = value; SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "0.0,1.0,0.01")]
    public float FisheyeEquidistant
    {
        get => _fisheyeEquidistant;
        set { _fisheyeEquidistant = Mathf.Clamp(value, 0.0f, 1.0f); SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "-0.65,0.65,0.005")]
    public float FisheyeK1
    {
        get => _fisheyeK1;
        set { _fisheyeK1 = Mathf.Clamp(value, -0.65f, 0.65f); SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "-0.50,0.50,0.005")]
    public float FisheyeK2
    {
        get => _fisheyeK2;
        set { _fisheyeK2 = Mathf.Clamp(value, -0.50f, 0.50f); SyncUniforms(); }
    }

    [Export]
    public Vector2 FisheyePrincipalOffset
    {
        get => _fisheyePrincipalOffset;
        set { _fisheyePrincipalOffset = value; SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "0.5,1.5,0.01")]
    public float FisheyeVerticalScale
    {
        get => _fisheyeVerticalScale;
        set { _fisheyeVerticalScale = Mathf.Clamp(value, 0.5f, 1.5f); SyncUniforms(); }
    }

    [ExportGroup("Plane Curve Trim (Local Mesh Tweak)")]
    [Export(PropertyHint.Range, "-0.8,0.8,0.01")]
    public float PlaneBarrelBow
    {
        get => _planeBarrelBow;
        set { _planeBarrelBow = Mathf.Clamp(value, -0.8f, 0.8f); SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "-0.8,0.8,0.01")]
    public float PlaneCrossbarCurve
    {
        get => _planeCrossbarCurve;
        set { _planeCrossbarCurve = Mathf.Clamp(value, -0.8f, 0.8f); SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "-0.6,0.6,0.01")]
    public float PlaneFarTaper
    {
        get => _planeFarTaper;
        set { _planeFarTaper = Mathf.Clamp(value, -0.6f, 0.6f); SyncUniforms(); }
    }

    [ExportGroup("Vehicle & Plane Mesh")]
    [Export(PropertyHint.Range, "0.8,3.5,0.05,suffix:m")]
    public float TrackWidthM
    {
        get => _trackWidthM;
        set { _trackWidthM = Mathf.Max(0.4f, value); SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "1.2,6.0,0.05,suffix:m")]
    public float WheelbaseM
    {
        get => _wheelbaseM;
        set { _wheelbaseM = Mathf.Max(0.8f, value); SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "8.0,24.0,0.5")]
    public float SteeringRatio
    {
        get => _steeringRatio;
        set { _steeringRatio = Mathf.Max(1.0f, value); SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "1.0,10.0,0.1,suffix:m")]
    public float GuidelineLengthM
    {
        get => _guidelineLengthM;
        set { _guidelineLengthM = Mathf.Max(0.5f, value); SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "-5.0,5.0,0.05,suffix:m")]
    public float OriginOffsetZM
    {
        get => _originOffsetZM;
        set { _originOffsetZM = value; SyncUniforms(); }
    }

    [Export(PropertyHint.Range, "0.03,0.25,0.005,suffix:m")]
    public float RailWidthM
    {
        get => _railWidthM;
        set { _railWidthM = Mathf.Clamp(value, 0.02f, 0.35f); SyncUniforms(); }
    }

    [Export]
    public Vector2 PlaneSize
    {
        get => _planeSize;
        set
        {
            _planeSize = new Vector2(Mathf.Max(2.0f, value.X), Mathf.Max(2.0f, value.Y));
            SyncPlaneGeometry();
        }
    }

    [Export(PropertyHint.Range, "8,128,4")]
    public int PlaneSubdivisions
    {
        get => _planeSubdivisions;
        set
        {
            _planeSubdivisions = Mathf.Clamp(value, 4, 128);
            SyncPlaneGeometry();
        }
    }

    [ExportGroup("Colors")]
    [Export]
    public Color PlaneColor
    {
        get => _planeColor;
        set { _planeColor = value; SyncUniforms(); }
    }

    [Export]
    public Color NearZoneColor
    {
        get => _nearZoneColor;
        set { _nearZoneColor = value; SyncUniforms(); }
    }

    [Export]
    public Color MidZoneColor
    {
        get => _midZoneColor;
        set { _midZoneColor = value; SyncUniforms(); }
    }

    [Export]
    public Color FarZoneColor
    {
        get => _farZoneColor;
        set { _farZoneColor = value; SyncUniforms(); }
    }

    [Export]
    public Color DynamicPathColor
    {
        get => _dynamicPathColor;
        set { _dynamicPathColor = value; SyncUniforms(); }
    }

    public override void _Ready()
    {
        EnsurePlaneAndShader();
        SyncUniforms();
    }

    private void EnsurePlaneAndShader()
    {
        _planeMesh = Mesh as PlaneMesh ?? new PlaneMesh();
        SyncPlaneGeometry();
        Mesh = _planeMesh;

        _shaderMaterial = MaterialOverride as ShaderMaterial ?? new ShaderMaterial();
        if (_shaderMaterial.Shader == null)
            _shaderMaterial.Shader = DefaultShader;
        MaterialOverride = _shaderMaterial;
    }

    private void SyncPlaneGeometry()
    {
        if (_planeMesh == null) return;
        _planeMesh.Size = _planeSize;
        _planeMesh.SubdivideWidth = _planeSubdivisions;
        _planeMesh.SubdivideDepth = _planeSubdivisions;
    }

    public void SyncUniforms()
    {
        if (_shaderMaterial == null)
        {
            if (!IsInsideTree()) return;
            EnsurePlaneAndShader();
        }
        _shaderMaterial.SetShaderParameter("steering_angle_deg", _steeringAngleDeg);
        _shaderMaterial.SetShaderParameter("reverse_direction", _reverseDirection);
        _shaderMaterial.SetShaderParameter("show_static_guidelines", _showStatic);
        _shaderMaterial.SetShaderParameter("show_dynamic_guidelines", _showDynamic);
        _shaderMaterial.SetShaderParameter("show_ground_plane", _showPlane);
        _shaderMaterial.SetShaderParameter("show_meter_grid", _showGrid);
        _shaderMaterial.SetShaderParameter("luxury_glow", _luxuryGlow);

        _shaderMaterial.SetShaderParameter("fisheye_enabled", _fisheyeEnabled);
        _shaderMaterial.SetShaderParameter("fisheye_equidistant", _fisheyeEquidistant);
        _shaderMaterial.SetShaderParameter("fisheye_k1", _fisheyeK1);
        _shaderMaterial.SetShaderParameter("fisheye_k2", _fisheyeK2);
        _shaderMaterial.SetShaderParameter("fisheye_principal_offset", _fisheyePrincipalOffset);
        _shaderMaterial.SetShaderParameter("fisheye_vertical_scale", _fisheyeVerticalScale);

        _shaderMaterial.SetShaderParameter("plane_barrel_bow", _planeBarrelBow);
        _shaderMaterial.SetShaderParameter("plane_crossbar_curve", _planeCrossbarCurve);
        _shaderMaterial.SetShaderParameter("plane_far_taper", _planeFarTaper);

        _shaderMaterial.SetShaderParameter("track_width_m", _trackWidthM);
        _shaderMaterial.SetShaderParameter("wheelbase_m", _wheelbaseM);
        _shaderMaterial.SetShaderParameter("steering_ratio", _steeringRatio);
        _shaderMaterial.SetShaderParameter("guideline_length_m", _guidelineLengthM);
        _shaderMaterial.SetShaderParameter("origin_offset_z_m", _originOffsetZM);
        _shaderMaterial.SetShaderParameter("rail_width_m", _railWidthM);

        _shaderMaterial.SetShaderParameter("plane_color", _planeColor);
        _shaderMaterial.SetShaderParameter("near_zone_color", _nearZoneColor);
        _shaderMaterial.SetShaderParameter("mid_zone_color", _midZoneColor);
        _shaderMaterial.SetShaderParameter("far_zone_color", _farZoneColor);
        _shaderMaterial.SetShaderParameter("dynamic_path_color", _dynamicPathColor);
    }
}
