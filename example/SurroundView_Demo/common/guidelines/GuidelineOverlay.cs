using Godot;

/// <summary>
/// Calibrated parking guidelines drawn over a camera view.
/// Ground points are projected through the active camera calibration profile
/// (CameraCalibration) with safe depth clamping and optional distance labels.
/// </summary>
[GlobalClass]
public partial class GuidelineOverlay : Control
{
    [ExportGroup("Vehicle")]
    [Export] public float TrackWidthM { get; set; } = 1.9f;
    [Export] public float WheelbaseM { get; set; } = 2.9f;
    [Export] public float SteeringRatio { get; set; } = 15.0f;
    [ExportGroup("Camera")]
    [Export] public float CameraHeightM { get; set; } = 0.88f;
    [Export] public float CameraPitchDeg { get; set; } = 26.0f;
    [Export] public float HorizontalFovDeg { get; set; } = 138.0f;
    private Cam _activeCam = Cam.Front;
    [Export]
    public Cam ActiveCam
    {
        get => _activeCam;
        set
        {
            _activeCam = value;
            SyncCalibration();
            QueueRedraw();
        }
    }
    [ExportGroup("Range")]
    [Export] public float NearM { get; set; } = 0.5f;
    [Export] public float FarM { get; set; } = 3.0f;
    /// <summary>Writes the distance beside each cross bar.</summary>
    [Export] public bool ShowDistanceLabels { get; set; } = true;

    private static readonly Color Red = new(1.0f, 0.33f, 0.33f);
    private static readonly Color Amber = new(1.0f, 0.78f, 0.28f);
    private static readonly Color Green = new(0.3f, 0.86f, 0.56f);
    private static readonly Color PathColor = new Color(0.23f, 0.51f, 0.98f, 1.0f);

    public override void _Ready()
    {
        MouseFilter = MouseFilterEnum.Ignore;
        SyncCalibration();
        Resized += QueueRedraw;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed += QueueRedraw;
        SignalHub.Instance.Vehicle.SteeringAngleChanged += OnSteeringChanged;
    }

    public override void _ExitTree()
    {
        Resized -= QueueRedraw;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed -= QueueRedraw;
        if (SignalHub.Instance != null)
            SignalHub.Instance.Vehicle.SteeringAngleChanged -= OnSteeringChanged;
    }

    private void SyncCalibration()
    {
        CameraCalProfile cal = CameraCalibration.GetCamera(_activeCam);
        CameraHeightM = cal.HeightM;
        CameraPitchDeg = cal.PitchDeg;
        HorizontalFovDeg = cal.FovDeg;
    }

    private void OnSteeringChanged(float _value) => QueueRedraw();

    /// <summary>Ground point in metres (x right, y ahead of camera) to view pixels.</summary>
    public Vector2 Project(Vector2 ground)
    {
        float pitch = Mathf.DegToRad(CameraPitchDeg);
        float cover = Mathf.Max(Size.X, Size.Y * 1.7778f);
        float focal = cover * 0.5f / Mathf.Tan(Mathf.DegToRad(Mathf.Clamp(HorizontalFovDeg, 40.0f, 175.0f)) * 0.5f);
        float depth = Mathf.Max(0.05f, ground.Y * Mathf.Cos(pitch) + CameraHeightM * Mathf.Sin(pitch));
        float down = CameraHeightM * Mathf.Cos(pitch) - ground.Y * Mathf.Sin(pitch);
        return new Vector2(Size.X * 0.5f + focal * ground.X / depth, Size.Y * 0.5f + focal * down / depth);
    }

    public override void _Draw()
    {
        ViewSettings settings = ViewState.Instance?.Settings;
        if (settings == null) return;
        if (settings.StaticGuidelines) DrawStatic();
        if (settings.DynamicGuidelines) DrawDynamic();
    }

    private void Stroke(Vector2 from, Vector2 to, Color color, float width)
    {
        DrawLine(from, to, color, width, true);
        DrawCircle(from, width * 0.5f, color);
        DrawCircle(to, width * 0.5f, color);
    }

    /// <summary>Vehicle width as two rails, banded by distance, with a labelled bar at each metre.</summary>
    private void DrawStatic()
    {
        float half = TrackWidthM * 0.5f;
        float width = Mathf.Max(3.0f, Size.Y * 0.009f);
        Font font = GetThemeDefaultFont();
        int fontSize = Mathf.Max(12, (int)(Size.Y * 0.034f));
        (float From, float To, Color Color)[] bands =
        {
            (NearM, 1.0f, Red),
            (1.0f, 2.0f, Amber),
            (2.0f, FarM, Green),
        };
        foreach (var band in bands)
        {
            foreach (float side in new[] { -1.0f, 1.0f })
                Stroke(Project(new Vector2(side * half, band.From)), Project(new Vector2(side * half, band.To)), band.Color, width);
            Vector2 left = Project(new Vector2(-half, band.To));
            Vector2 right = Project(new Vector2(half, band.To));
            DrawDashedLine(left, right, new Color(1.0f, 1.0f, 1.0f, 0.85f), width * 0.45f, width * 1.8f);
            if (ShowDistanceLabels)
            {
                string label = $"{(int)band.To} m";
                Vector2 pos = right + new Vector2(width * 2.0f, fontSize * 0.35f);
                DrawStringOutline(font, pos, label, HorizontalAlignment.Left, -1, fontSize, 4, new Color(0.0f, 0.0f, 0.0f, 0.55f));
                DrawString(font, pos, label, HorizontalAlignment.Left, -1, fontSize, Colors.White);
            }
        }
    }

    /// <summary>Predicted path of both vehicle edges for the current steering angle, fading with distance.</summary>
    private void DrawDynamic()
    {
        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);
        float half = TrackWidthM * 0.5f;
        float width = Mathf.Max(2.0f, Size.Y * 0.007f);
        foreach (float side in new[] { -1.0f, 1.0f })
        {
            Vector2 previous = Project(PathPoint(wheelAngle, side * half, NearM));
            for (int step = 1; step <= 24; step++)
            {
                Vector2 point = Project(PathPoint(wheelAngle, side * half, NearM + (FarM - NearM) * step / 24.0f));
                DrawLine(previous, point, new Color(PathColor, Mathf.Lerp(1.0f, 0.2f, step / 24.0f)), width, true);
                previous = point;
            }
        }
    }

    private Vector2 PathPoint(float wheelAngle, float offset, float travelled)
    {
        if (Mathf.Abs(wheelAngle) < 0.004f)
            return new Vector2(offset, travelled);
        float radius = WheelbaseM / Mathf.Tan(wheelAngle);
        float swept = travelled / radius;
        return new Vector2(-radius + (radius + offset) * Mathf.Cos(swept), (radius + offset) * Mathf.Sin(swept));
    }
}
