using Godot;

/// <summary>
/// Standalone, zero-dependency C# controller for parking_guidelines_plane.gdshader on a PlaneMesh.
/// Drop addons/parking_guidelines/guidelines_on_plane.tscn into any Godot 4 .NET 3D scene and
/// update SteeringAngleDeg / ReverseDirection at runtime (also live-previews in the Editor via [Tool]).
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

    private float _trackWidthM = 1.9f;
    private float _wheelbaseM = 2.9f;
    private float _steeringRatio = 15.0f;
    private float _guidelineLengthM = 3.0f;
    private float _originOffsetZM = 1.4f;
    private float _railWidthM = 0.085f;
    private Vector2 _planeSize = new(10.0f, 10.0f);

    private Color _planeColor = new(0.075f, 0.088f, 0.112f, 0.94f);
    private Color _nearZoneColor = new(0.96f, 0.30f, 0.28f, 0.96f);
    private Color _midZoneColor = new(0.98f, 0.74f, 0.22f, 0.96f);
    private Color _farZoneColor = new(0.28f, 0.86f, 0.56f, 0.96f);
    private Color _dynamicPathColor = new(0.23f, 0.56f, 1.00f, 1.00f);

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

    [ExportGroup("Vehicle & Geometry")]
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
            if (_planeMesh != null) _planeMesh.Size = _planeSize;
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
        _planeMesh = Mesh as PlaneMesh ?? new PlaneMesh { Size = _planeSize };
        _planeMesh.Size = _planeSize;
        Mesh = _planeMesh;

        _shaderMaterial = MaterialOverride as ShaderMaterial ?? new ShaderMaterial();
        if (_shaderMaterial.Shader == null)
            _shaderMaterial.Shader = DefaultShader;
        MaterialOverride = _shaderMaterial;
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
