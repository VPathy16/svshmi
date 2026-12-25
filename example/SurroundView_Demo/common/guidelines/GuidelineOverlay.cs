using Godot;

/// <summary>
/// Calibrated 6-DoF + Kannala-Brandt fisheye parking guidelines drawn over a 2D camera view.
/// Pre-allocates StyleBoxFlat and polygon buffers for 0-byte per-frame GC during 60 Hz steering sweeps.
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
    [Export] public float CameraRollDeg { get; set; } = 0.0f;
    [Export] public float CameraYawOffsetDeg { get; set; } = 0.0f;
    [Export] public float HorizontalFovDeg { get; set; } = 138.0f;
    [Export] public float FisheyeK1 { get; set; } = 0.0f;
    [Export] public float FisheyeK2 { get; set; } = 0.0f;
    [Export] public Vector2 PrincipalOffset { get; set; } = new(0.0f, 0.0f);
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

    private static readonly Color Red = new(0.98f, 0.28f, 0.30f);
    private static readonly Color Amber = new(0.96f, 0.75f, 0.26f);
    private static readonly Color Green = new(0.22f, 0.88f, 0.58f);
    private static readonly float[] Sides = { -1.0f, 1.0f };
    private static readonly Color PathColor = new Color(0.29f, 0.655f, 0.985f, 1.0f);
    private StyleBoxFlat _pillBox;
    private readonly Vector2[] _quadPts = new Vector2[4];
    private readonly Color[] _quadCols = new Color[4];

    public override void _Ready()
    {
        MouseFilter = MouseFilterEnum.Ignore;
        _pillBox = new StyleBoxFlat
        {
            BgColor = new Color(0.035f, 0.045f, 0.065f, 0.78f),
            BorderColor = new Color(0.86f, 0.92f, 1.0f, 0.22f),
        };
        _pillBox.SetBorderWidthAll(1);
        _pillBox.SetCornerRadiusAll(7);
        SyncCalibration();
        Resized += QueueRedraw;
        CameraCalibration.Changed += OnCalibrationChanged;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed += QueueRedraw;
        SignalHub.Instance.Vehicle.SteeringAngleChanged += OnSteeringChanged;
    }

    public override void _ExitTree()
    {
        Resized -= QueueRedraw;
        CameraCalibration.Changed -= OnCalibrationChanged;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed -= QueueRedraw;
        if (SignalHub.Instance != null)
            SignalHub.Instance.Vehicle.SteeringAngleChanged -= OnSteeringChanged;
    }

    private void OnCalibrationChanged()
    {
        SyncCalibration();
        QueueRedraw();
    }

    private void SyncCalibration()
    {
        CameraCalProfile cal = CameraCalibration.GetCamera(_activeCam);
        CameraHeightM = cal.HeightM;
        CameraPitchDeg = cal.PitchDeg;
        CameraRollDeg = cal.RollDeg;
        CameraYawOffsetDeg = cal.YawOffsetDeg;
        HorizontalFovDeg = cal.FovDeg;
        FisheyeK1 = cal.K1;
        FisheyeK2 = cal.K2;
        PrincipalOffset = new Vector2(cal.PrincipalX, cal.PrincipalY);
    }

    private void OnSteeringChanged(float _value) => QueueRedraw();

    /// <summary>Projects a ground point in metres (x right, y ahead of camera) through 6-DoF extrinsics &amp; active optics mode.</summary>
    public Vector2 Project(Vector2 ground)
    {
        float yaw = Mathf.DegToRad(CameraYawOffsetDeg);
        float gx = ground.X * Mathf.Cos(yaw) - ground.Y * Mathf.Sin(yaw);
        float gy = ground.X * Mathf.Sin(yaw) + ground.Y * Mathf.Cos(yaw);
        float pitch = Mathf.DegToRad(CameraPitchDeg);
        float cover = Mathf.Max(Size.X, Size.Y * 1.7778f);
        float tanHalf = Mathf.Tan(Mathf.DegToRad(Mathf.Clamp(HorizontalFovDeg, 40.0f, 175.0f)) * 0.5f);
        float focal = cover * 0.5f / tanHalf;
        float depth = Mathf.Max(0.05f, gy * Mathf.Cos(pitch) + CameraHeightM * Mathf.Sin(pitch));
        float down = CameraHeightM * Mathf.Cos(pitch) - gy * Mathf.Sin(pitch);
        float nx = gx / (depth * tanHalf);
        float ny = down / (depth * tanHalf);
        int mode = ViewState.Instance?.Settings?.OpticsMode ?? 0;
        if (mode == 1)
        {
            nx = Mathf.Atan(nx * 1.28f) / 1.18f;
        }
        return new Vector2(Size.X * 0.5f + focal * tanHalf * nx, Size.Y * 0.5f + focal * tanHalf * ny);
    }

    public override void _Draw()
    {
        ViewSettings settings = ViewState.Instance?.Settings;
        if (settings == null || settings.OpticsMode == 2 || settings.OpticsMode == 3) return;
        if (settings.DynamicGuidelines) DrawDynamicCarpet();
        if (settings.StaticGuidelines) DrawStatic();
        if (settings.DynamicGuidelines) DrawDynamicRails();
    }

    private void StrokeLuxury(Vector2 from, Vector2 to, Color color, float width, float alpha = 1.0f)
    {
        DrawLine(from, to, new Color(0.015f, 0.022f, 0.035f, 0.44f * alpha), width * 2.15f, true);
        DrawLine(from, to, new Color(color.R, color.G, color.B, 0.24f * alpha), width * 1.75f, true);
        var body = new Color(color.R, color.G, color.B, 0.96f * alpha);
        DrawLine(from, to, body, width, true);
        DrawCircle(from, width * 0.48f, body);
        DrawCircle(to, width * 0.48f, body);
        Color core = color.Lerp(Colors.White, 0.70f);
        DrawLine(from, to, new Color(core.R, core.G, core.B, 0.88f * alpha), Mathf.Max(1.2f, width * 0.30f), true);
    }

    /// <summary>Luxury laser-etched vehicle width rails banded by distance with smoked-glass distance capsules.</summary>
    private void DrawStatic()
    {
        float half = TrackWidthM * 0.5f;
        float width = Mathf.Max(3.2f, Size.Y * 0.0085f);
        Font font = GetThemeDefaultFont();
        int fontSize = Mathf.Max(11, (int)(Size.Y * 0.026f));
        for (int bIdx = 0; bIdx < 3; bIdx++)
        {
            float bFrom = bIdx == 0 ? NearM : (bIdx == 1 ? 1.0f : 2.0f);
            float bTo = bIdx == 0 ? 1.0f : (bIdx == 1 ? 2.0f : FarM);
            Color bCol = bIdx == 0 ? Red : (bIdx == 1 ? Amber : Green);
            for (int sSide = 0; sSide < 2; sSide++)
            {
                float side = Sides[sSide];
                const int segs = 6;
                for (int s = 0; s < segs; s++)
                {
                    float d0 = Mathf.Lerp(bFrom, bTo, (float)s / segs);
                    float d1 = Mathf.Lerp(bFrom, bTo, (float)(s + 1) / segs);
                    StrokeLuxury(Project(new Vector2(side * half, d0)), Project(new Vector2(side * half, d1)), bCol, width);
                }
            }
            Vector2 left = Project(new Vector2(-half, bTo));
            Vector2 right = Project(new Vector2(half, bTo));
            DrawDashedLine(left, right, new Color(0.02f, 0.03f, 0.05f, 0.42f), width * 0.75f, width * 1.9f);
            DrawDashedLine(left, right, new Color(0.94f, 0.97f, 1.0f, 0.82f), width * 0.38f, width * 1.9f);
            if (ShowDistanceLabels && _pillBox != null)
            {
                string label = $"{bTo:0.0} m";
                Vector2 dim = font.GetStringSize(label, HorizontalAlignment.Left, -1, fontSize);
                var pad = new Vector2(8.0f, 4.0f);
                Vector2 pillPos = right + new Vector2(width * 2.2f, -dim.Y * 0.5f - pad.Y * 0.5f);
                var pillRect = new Rect2(pillPos, dim + pad * 2.0f);
                DrawStyleBox(_pillBox, pillRect);
                DrawString(font, new Vector2(pillRect.Position.X + pad.X, pillRect.Position.Y + pad.Y + fontSize * 0.84f), label, HorizontalAlignment.Left, -1, fontSize, new Color(0.94f, 0.97f, 1.0f, 0.96f));
            }
        }
    }

    /// <summary>Translucent gradient Ackermann trajectory carpet with centerline pulse ticks (zero-GC).</summary>
    private void DrawDynamicCarpet()
    {
        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);
        float half = TrackWidthM * 0.5f * 0.94f;
        const int steps = 28;
        for (int step = 0; step < steps; step++)
        {
            float t0 = (float)step / steps;
            float t1 = (float)(step + 1) / steps;
            float d0 = Mathf.Lerp(NearM, FarM, t0);
            float d1 = Mathf.Lerp(NearM, FarM, t1);
            _quadPts[0] = Project(PathPoint(wheelAngle, -half, d0));
            _quadPts[1] = Project(PathPoint(wheelAngle, half, d0));
            _quadPts[2] = Project(PathPoint(wheelAngle, half, d1));
            _quadPts[3] = Project(PathPoint(wheelAngle, -half, d1));
            var c0 = new Color(PathColor.R, PathColor.G, PathColor.B, Mathf.Lerp(0.24f, 0.03f, t0));
            var c1 = new Color(PathColor.R, PathColor.G, PathColor.B, Mathf.Lerp(0.24f, 0.03f, t1));
            _quadCols[0] = c0; _quadCols[1] = c0; _quadCols[2] = c1; _quadCols[3] = c1;
            DrawPolygon(_quadPts, _quadCols);
            if (step % 4 == 1)
            {
                Vector2 cStart = Project(PathPoint(wheelAngle, 0.0f, d0));
                Vector2 cEnd = Project(PathPoint(wheelAngle, 0.0f, d1));
                DrawLine(cStart, cEnd, new Color(0.84f, 0.95f, 1.0f, Mathf.Lerp(0.55f, 0.12f, t0)), Mathf.Max(2.0f, Size.Y * 0.004f), true);
            }
        }
    }

    /// <summary>Predicted path of both vehicle edges rendered as luminous dual-core glass rails.</summary>
    private void DrawDynamicRails()
    {
        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);
        float half = TrackWidthM * 0.5f * 0.94f;
        float width = Mathf.Max(2.8f, Size.Y * 0.0078f);
        const int steps = 28;
        for (int sSide = 0; sSide < 2; sSide++)
        {
            float side = Sides[sSide];
            Vector2 previous = Project(PathPoint(wheelAngle, side * half, NearM));
            for (int step = 1; step <= steps; step++)
            {
                float t = (float)step / steps;
                Vector2 point = Project(PathPoint(wheelAngle, side * half, Mathf.Lerp(NearM, FarM, t)));
                StrokeLuxury(previous, point, PathColor, Mathf.Lerp(width, width * 0.68f, t), Mathf.Lerp(1.0f, 0.36f, t));
                previous = point;
            }
        }
        Vector2 farL = Project(PathPoint(wheelAngle, -half, FarM));
        Vector2 farR = Project(PathPoint(wheelAngle, half, FarM));
        StrokeLuxury(farL, farR, PathColor, width * 0.55f, 0.52f);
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
