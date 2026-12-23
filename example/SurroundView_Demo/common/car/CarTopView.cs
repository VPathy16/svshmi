using Godot;

/// <summary>
/// The car seen from above, to scale in metres, with sensor arcs on all four sides.
/// The side of a camera with a fault blacks out its stitched ground sector.
/// </summary>
[GlobalClass]
public partial class CarTopView : Control
{
    public enum PathMode { None, Ahead, Behind, ByGear }

    private static readonly Color Accent = new Color(0.23f, 0.51f, 0.98f, 1.0f);
    private static readonly Color Track = new Color(0.145f, 0.16f, 0.192f, 1.0f);
    private static readonly Color PathColor = new Color(0.23f, 0.51f, 0.98f, 1.0f);
    private const float RingM = 1.72f;
    private static readonly Color[] Levels = { new(1.0f, 0.33f, 0.33f), new(1.0f, 0.76f, 0.26f), new(0.3f, 0.86f, 0.56f), new(0.3f, 0.86f, 0.56f) };
    private static readonly float[] BandDistances = { 0.4f, 0.68f, 0.96f, 1.24f };
    private const float BandWidthM = 0.17f;
    private const float ArcHalfAngle = 0.96f;
    private static readonly float[] GlowWidths = { 3.0f, 1.9f, 1.0f };
    private static readonly float[] GlowAlphas = { 0.1f, 0.2f, 1.0f };
    private static readonly float[] ParkingLimitsM = { 0.55f, 0.85f, 1.15f, 1.5f };
    private static readonly float[] TrafficLimitsM = { 3.0f, 6.0f, 10.0f, 15.0f };

    /// <summary>Top-view artwork of the car, nose up (transparent PNG or SVG).</summary>
    [Export] public Texture2D CarTexture { get; set; }
    /// <summary>Optional stitched 2D Bird-Eye View (BEV) surround camera feed behind the vehicle.</summary>
    [Export] public Texture2D BevTexture { get; set; }
    [Export] public float CarLengthM { get; set; } = 4.6f;
    [Export] public float CarWidthM { get; set; } = 1.9f;
    [Export] public float WheelbaseM { get; set; } = 2.9f;
    [Export] public float SteeringRatio { get; set; } = 15.0f;
    /// <summary>Metres of ground shown around the car on each side.</summary>
    [Export] public float MarginM { get; set; } = 2.1f;

    private int _activeCamera = -1;
    /// <summary>Camera whose field of view is highlighted (0 front, 1 rear, 2 left, 3 right), or -1 for none.</summary>
    [Export]
    public int ActiveCamera
    {
        get => _activeCamera;
        set
        {
            _activeCamera = value;
            QueueRedraw();
        }
    }

    private PathMode _path = PathMode.None;
    /// <summary>Where the predicted path is drawn. It bends with the steering angle.</summary>
    [Export]
    public PathMode Path
    {
        get => _path;
        set
        {
            _path = value;
            QueueRedraw();
        }
    }

    public override void _Ready()
    {
        Resized += QueueRedraw;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed += QueueRedraw;
        var hub = SignalHub.Instance;
        hub.Vehicle.SteeringAngleChanged += OnSteeringChanged;
        hub.Vehicle.GearChanged += OnGearChanged;
        hub.Camera.FaultChanged += OnFaultChanged;
        hub.Sensor.UltrasonicDistanceChanged += OnSensorChanged;
        hub.Sensor.CrossTrafficDistanceChanged += OnSensorChanged;
    }

    public override void _ExitTree()
    {
        Resized -= QueueRedraw;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed -= QueueRedraw;
        var hub = SignalHub.Instance;
        if (hub != null)
        {
            hub.Vehicle.SteeringAngleChanged -= OnSteeringChanged;
            hub.Vehicle.GearChanged -= OnGearChanged;
            hub.Camera.FaultChanged -= OnFaultChanged;
            hub.Sensor.UltrasonicDistanceChanged -= OnSensorChanged;
            hub.Sensor.CrossTrafficDistanceChanged -= OnSensorChanged;
        }
    }
    private void OnSteeringChanged(float _value) => QueueRedraw();
    private void OnGearChanged(Gear _value) => QueueRedraw();
    private void OnFaultChanged(Cam _index, bool _value) => QueueRedraw();
    private void OnSensorChanged(int _index, float _value) => QueueRedraw();

    /// <summary>Pixels per metre that fit the car and its margin into this control.</summary>
    public float ScalePx() => Mathf.Min(Size.X / (CarWidthM + MarginM * 2.0f), Size.Y / (CarLengthM + MarginM * 2.0f));

    /// <summary>Car coordinates in metres (x right, y towards rear) to pixels.</summary>
    public Vector2 ToPx(Vector2 pointM) => Size * 0.5f + pointM * ScalePx();

    /// <summary>Position of one view angle button in pixels: 0 ahead of nose, clockwise in 45 degree steps.</summary>
    public Vector2 RingPoint(int index)
    {
        Vector2 half = new Vector2(CarWidthM, CarLengthM) * 0.5f;
        Vector2 side = half + new Vector2(RingM, RingM);
        Vector2 corner = half + new Vector2(0.75f, 0.45f);
        Vector2[] points =
        {
            new(0.0f, -side.Y), new(corner.X, -corner.Y), new(side.X, 0.0f), new(corner.X, corner.Y),
            new(0.0f, side.Y), new(-corner.X, corner.Y), new(-side.X, 0.0f), new(-corner.X, -corner.Y),
        };
        return ToPx(points[index]);
    }

    public override void _Draw()
    {
        float unit = ScalePx();
        Vector2 half = new Vector2(CarWidthM, CarLengthM) * 0.5f;
        if (BevTexture != null)
        {
            Vector2 texSize = BevTexture.GetSize();
            if (texSize.X > 0.0f && texSize.Y > 0.0f)
            {
                float zoom = Mathf.Max(Size.X / texSize.X, Size.Y / texSize.Y);
                Vector2 srcSize = Size / zoom;
                var src = new Rect2((texSize - srcSize) * 0.5f, srcSize);
                DrawTextureRectRegion(BevTexture, new Rect2(Vector2.Zero, Size), src);
                DrawRect(new Rect2(Vector2.Zero, Size), new Color(0.04f, 0.05f, 0.07f, 0.32f));
            }
        }
        DrawFaultSectors(half);
        if (_activeCamera >= 0 && !SignalHub.Instance.Camera.GetFault((Cam)_activeCamera))
            DrawFieldOfView(half);
        DrawArcs(half);
        if (_path != PathMode.None && (ViewState.Instance?.Settings?.TopViewGuidelines ?? true))
            DrawPath(half);
        if (CarTexture != null)
        {
            Vector2 texSz = CarTexture.GetSize();
            float drawH = half.Y * 2.18f * unit;
            float drawW = texSz.Y > 0.0f ? drawH * (texSz.X / Mathf.Max(1.0f, texSz.Y)) : half.X * 2.2f * unit;
            var carRect = new Rect2(Size * 0.5f - new Vector2(drawW, drawH) * 0.5f, new Vector2(drawW, drawH));
            DrawTextureRect(CarTexture, new Rect2(carRect.Position + new Vector2(0.0f, 5.0f), carRect.Size), false, new Color(0.0f, 0.0f, 0.0f, 0.52f));
            DrawTextureRect(CarTexture, carRect, false);
        }
    }

    /// <summary>Blacks out the stitched top-view ground sector for any camera reporting a fault.</summary>
    private void DrawFaultSectors(Vector2 half)
    {
        Vector2 fl = ToPx(new Vector2(-half.X, -half.Y));
        Vector2 fr = ToPx(new Vector2(half.X, -half.Y));
        Vector2 rr = ToPx(new Vector2(half.X, half.Y));
        Vector2 rl = ToPx(new Vector2(-half.X, half.Y));
        var tl = new Vector2(0.0f, 0.0f);
        var tr = new Vector2(Size.X, 0.0f);
        var br = new Vector2(Size.X, Size.Y);
        var bl = new Vector2(0.0f, Size.Y);
        Vector2[][] polys =
        {
            new[] { tl, tr, fr, fl },
            new[] { rl, rr, br, bl },
            new[] { tl, fl, rl, bl },
            new[] { fr, tr, br, rr },
        };
        Vector2[][] seams =
        {
            new[] { fl, tl, fr, tr },
            new[] { rl, bl, rr, br },
            new[] { fl, tl, rl, bl },
            new[] { fr, tr, rr, br },
        };
        string[] labels = { "FRONT FAULT", "REAR FAULT", "LEFT FAULT", "RIGHT FAULT" };
        Vector2[] labelPts =
        {
            new(Size.X * 0.5f, fl.Y * 0.64f),
            new(Size.X * 0.5f, rr.Y + (Size.Y - rr.Y) * 0.36f),
            new(fl.X * 0.48f, Size.Y * 0.5f + 66.0f),
            new(fr.X + (Size.X - fr.X) * 0.52f, Size.Y * 0.5f + 66.0f),
        };
        Font font = GetThemeDefaultFont();
        int fsize = Mathf.Max(11, (int)(Size.X * 0.023f));
        for (int side = 0; side < 4; side++)
        {
            if (!SignalHub.Instance.Camera.GetFault((Cam)side)) continue;
            DrawColoredPolygon(polys[side], new Color(0.015f, 0.018f, 0.024f, 0.97f));
            Vector2[] s = seams[side];
            DrawLine(s[0], s[1], new Color(0.95f, 0.28f, 0.26f, 0.90f), 2.0f, true);
            DrawLine(s[2], s[3], new Color(0.95f, 0.28f, 0.26f, 0.90f), 2.0f, true);
            DrawLine(s[0], s[2], new Color(0.95f, 0.28f, 0.26f, 0.72f), 2.0f, true);
            Vector2 c = labelPts[side];
            const float triR = 8.5f;
            float triY = c.Y - fsize * 1.65f;
            Vector2[] tri = { new(c.X, triY - triR), new(c.X - triR * 1.12f, triY + triR * 0.85f), new(c.X + triR * 1.12f, triY + triR * 0.85f) };
            DrawColoredPolygon(tri, new Color(0.95f, 0.28f, 0.26f, 0.24f));
            DrawPolyline(new[] { tri[0], tri[1], tri[2], tri[0] }, new Color(0.98f, 0.36f, 0.34f, 0.96f), 1.8f, true);
            string txt = labels[side];
            Vector2 dim = font.GetStringSize(txt, HorizontalAlignment.Left, -1, fsize);
            DrawString(font, new Vector2(c.X - dim.X * 0.5f, c.Y + fsize * 0.35f), txt, HorizontalAlignment.Left, -1, fsize, new Color(0.98f, 0.78f, 0.76f, 0.96f));
        }
    }

    /// <summary>A soft fan from the camera position, fading out with distance.</summary>
    private void DrawFieldOfView(Vector2 half)
    {
        Vector2[] origins = { new(0.0f, -half.Y), new(0.0f, half.Y), new(-half.X, -0.2f), new(half.X, -0.2f) };
        float[] facings = { -Mathf.Pi * 0.5f, Mathf.Pi * 0.5f, Mathf.Pi, 0.0f };
        Vector2 origin = origins[_activeCamera];
        float facing = facings[_activeCamera];
        var points = new Vector2[18];
        var colors = new Color[18];
        points[0] = ToPx(origin);
        colors[0] = new Color(Accent, 0.34f);
        for (int step = 0; step < 17; step++)
        {
            float angle = facing - 1.0f + 2.0f * step / 16.0f;
            points[step + 1] = ToPx(origin + new Vector2(Mathf.Cos(angle), Mathf.Sin(angle)) * MarginM);
            colors[step + 1] = new Color(Accent, 0.0f);
        }
        DrawPolygon(points, colors);
    }

    /// <summary>Predicted path of both vehicle edges for the current steering angle.</summary>
    private void DrawPath(Vector2 half)
    {
        bool behind = _path == PathMode.Behind;
        if (_path == PathMode.ByGear) behind = SignalHub.Instance.Vehicle.Gear == Gear.Reverse;
        if (SignalHub.Instance.Camera.GetFault(behind ? Cam.Rear : Cam.Front)) return;
        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);
        float direction = behind ? 1.0f : -1.0f;
        foreach (float side in new[] { -1.0f, 1.0f })
        {
            var points = new Vector2[15];
            for (int step = 0; step < 15; step++)
            {
                float travelled = MarginM * 0.8f * step / 14.0f;
                var local = new Vector2(side * half.X, travelled);
                if (Mathf.Abs(wheelAngle) >= 0.004f)
                {
                    float radius = WheelbaseM / Mathf.Tan(wheelAngle);
                    float swept = travelled / radius;
                    local = new Vector2(-radius + (radius + side * half.X) * Mathf.Cos(swept), (radius + side * half.X) * Mathf.Sin(swept));
                }
                points[step] = ToPx(new Vector2(local.X, direction * (half.Y + local.Y)));
            }
            for (int step = 0; step < points.Length - 1; step++)
            {
                float fade = 1.0f - 0.8f * step / (points.Length - 1);
                DrawLine(points[step], points[step + 1], new Color(PathColor, fade), 3.0f, true);
            }
        }
    }

    /// <summary>Four bands on every side of the car: front, rear, left, right.</summary>
    private void DrawArcs(Vector2 half)
    {
        float unit = ScalePx();
        Vector2[] centres = { new(0.0f, 0.25f - half.Y), new(0.0f, half.Y - 0.25f), new(0.25f - half.X, 0.0f), new(half.X - 0.25f, 0.0f) };
        float[] facings = { -Mathf.Pi * 0.5f, Mathf.Pi * 0.5f, Mathf.Pi, 0.0f };
        for (int side = 0; side < 4; side++)
        {
            if (SignalHub.Instance.Camera.GetFault((Cam)side)) continue;
            Vector2 centre = ToPx(centres[side]);
            float from = facings[side] - ArcHalfAngle;
            float to = facings[side] + ArcHalfAngle;
            for (int band = 0; band < BandDistances.Length; band++)
                DrawArc(centre, (0.25f + BandDistances[band]) * unit, from, to, 40, Track, BandWidthM * unit, true);
            Light(centre, BandWithin(TrafficLimitsM, SignalHub.Instance.Sensor.GetCrossTrafficDistance(side)), from, to);
            if (side < 2)
            {
                int perBumper = SensorSignals.UltrasonicDistanceCount / 2;
                float slice = ArcHalfAngle * 2.0f / perBumper;
                float turn = side == 0 ? 1.0f : -1.0f;
                for (int slot = 0; slot < perBumper; slot++)
                {
                    float start = facings[side] + (slot * slice - ArcHalfAngle) * turn;
                    Light(centre, BandWithin(ParkingLimitsM, SignalHub.Instance.Sensor.GetUltrasonicDistance(side * perBumper + slot)), start, start + slice * turn);
                }
            }
        }
    }

    private void Light(Vector2 centre, int band, float from, float to)
    {
        if (band < 0) return;
        float unit = ScalePx();
        for (int passIndex = 0; passIndex < GlowWidths.Length; passIndex++)
            DrawArc(centre, (0.25f + BandDistances[band]) * unit, from, to, 24, new Color(Levels[band], GlowAlphas[passIndex]), BandWidthM * unit * GlowWidths[passIndex], true);
    }

    private static int BandWithin(float[] limits, float distanceM)
    {
        for (int band = 0; band < limits.Length; band++)
            if (distanceM < limits[band]) return band;
        return -1;
    }
}
