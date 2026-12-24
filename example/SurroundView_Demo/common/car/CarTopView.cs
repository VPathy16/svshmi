using Godot;

/// <summary>
/// The car seen from above, to scale in metres, with translucent acoustic sonar arcs on all four sides.
/// Supports real-time 4-camera GLES 3.0 orthographic Bird-Eye View (IPM) GPU ground stitching.
/// The side of a camera with a fault blacks out its stitched ground sector.
/// </summary>
[GlobalClass]
public partial class CarTopView : Control
{
    public enum PathMode { None, Ahead, Behind, ByGear }

    private const string BevStitchShaderPath = "res://common/car/bev_stitch.gdshader";
    private static readonly Color Accent = new Color(0.29f, 0.655f, 0.985f, 1.0f);
    private static readonly Color Track = new(0.88f, 0.94f, 1.0f, 0.068f);
    private static readonly Color TrackRim = new(0.88f, 0.94f, 1.0f, 0.13f);
    private static readonly Color PathColor = new Color(0.29f, 0.655f, 0.985f, 1.0f);
    private const float RingM = 1.72f;
    private static readonly Color[] Levels = { new(0.98f, 0.28f, 0.30f), new(0.96f, 0.75f, 0.26f), new(0.22f, 0.88f, 0.58f), new(0.22f, 0.88f, 0.58f) };
    private static readonly float[] BandDistances = { 0.4f, 0.68f, 0.96f, 1.24f };
    private const float BandWidthM = 0.15f;
    private const float ArcHalfAngle = 0.96f;
    private static readonly float[] GlowWidths = { 2.8f, 1.65f, 0.95f };
    private static readonly float[] GlowAlphas = { 0.12f, 0.26f, 0.94f };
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

    private ColorRect _liveBevQuad;
    private ShaderMaterial _liveBevMat;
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
        _liveBevQuad = GetParent()?.GetNodeOrNull<ColorRect>("LiveBevQuad");
        if (_liveBevQuad != null && ResourceLoader.Exists(BevStitchShaderPath) && GD.Load<Shader>(BevStitchShaderPath) is Shader sh)
        {
            _liveBevMat = new ShaderMaterial { Shader = sh };
            _liveBevQuad.Material = _liveBevMat;
        }
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed += QueueRedraw;
        if (CameraPipeline.Instance != null)
            CameraPipeline.Instance.BackendChanged += OnBackendChanged;
        var hub = SignalHub.Instance;
        hub.Vehicle.SteeringAngleChanged += OnSteeringChanged;
        hub.Vehicle.GearChanged += OnGearChanged;
        hub.Camera.FaultChanged += OnFaultChanged;
        hub.Camera.FeedChanged += OnFeedChanged;
        hub.Sensor.UltrasonicDistanceChanged += OnSensorChanged;
        hub.Sensor.CrossTrafficDistanceChanged += OnSensorChanged;
    }

    public override void _ExitTree()
    {
        Resized -= QueueRedraw;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed -= QueueRedraw;
        if (CameraPipeline.Instance != null)
            CameraPipeline.Instance.BackendChanged -= OnBackendChanged;
        var hub = SignalHub.Instance;
        if (hub != null)
        {
            hub.Vehicle.SteeringAngleChanged -= OnSteeringChanged;
            hub.Vehicle.GearChanged -= OnGearChanged;
            hub.Camera.FaultChanged -= OnFaultChanged;
            hub.Camera.FeedChanged -= OnFeedChanged;
            hub.Sensor.UltrasonicDistanceChanged -= OnSensorChanged;
            hub.Sensor.CrossTrafficDistanceChanged -= OnSensorChanged;
        }
    }
    private void OnSteeringChanged(float _value) => QueueRedraw();
    private void OnGearChanged(Gear _value) => QueueRedraw();
    private void OnFaultChanged(Cam _index, bool _value) => QueueRedraw();
    private void OnFeedChanged(Cam _index, Texture2D _tex) => QueueRedraw();
    private void OnBackendChanged(string _backend) => QueueRedraw();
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
        bool usedLiveStitch = SyncLiveBevStitch(unit, half);
        if (!usedLiveStitch && BevTexture != null)
        {
            Vector2 texSize = BevTexture.GetSize();
            if (texSize.X > 0.0f && texSize.Y > 0.0f)
            {
                float zoom = Mathf.Max(Size.X / texSize.X, Size.Y / texSize.Y);
                Vector2 srcSize = Size / zoom;
                var src = new Rect2((texSize - srcSize) * 0.5f, srcSize);
                DrawTextureRectRegion(BevTexture, new Rect2(Vector2.Zero, Size), src);
                DrawRect(new Rect2(Vector2.Zero, Size), new Color(0.025f, 0.032f, 0.048f, 0.26f));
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
            DrawTextureRect(CarTexture, carRect.Grow(8.0f), false, new Color(0.0f, 0.0f, 0.0f, 0.24f));
            DrawTextureRect(CarTexture, new Rect2(carRect.Position + new Vector2(0.0f, 5.0f), carRect.Size), false, new Color(0.0f, 0.0f, 0.0f, 0.55f));
            DrawTextureRect(CarTexture, carRect, false, new Color(0.84f, 0.87f, 0.93f, 1.0f));
        }
    }

    private bool SyncLiveBevStitch(float unit, Vector2 half)
    {
        if (_liveBevQuad == null || _liveBevMat == null) return false;
        bool isLivePipeline = CameraPipeline.Instance != null && CameraPipeline.Instance.ActiveBackend != "mock";
        bool wantStitch = isLivePipeline || (ViewState.Instance?.Settings?.LiveBevStitch ?? false);
        if (!wantStitch)
        {
            _liveBevQuad.Visible = false;
            return false;
        }
        var camSig = SignalHub.Instance.Camera;
        string[] names = { "feed_front", "feed_rear", "feed_left", "feed_right" };
        var origins = new Vector3[4];
        var rights = new Vector3[4];
        var ups = new Vector3[4];
        var forwards = new Vector3[4];
        var lenses = new Vector2[4];
        var dists = new float[4];
        var k2s = new float[4];
        var live = new float[4];
        bool anyReady = false;
        for (int i = 0; i < 4; i++)
        {
            var cam = (Cam)i;
            Transform3D mount = CameraRig.Mount(cam, CarLengthM, CarWidthM);
            origins[i] = mount.Origin;
            rights[i] = mount.Basis.X;
            ups[i] = mount.Basis.Y;
            forwards[i] = -mount.Basis.Z;
            float tanX = Mathf.Tan(Mathf.DegToRad(Mathf.Clamp(CameraRig.FovDeg(cam), 40.0f, 175.0f)) * 0.5f);
            lenses[i] = new Vector2(tanX, tanX / 1.7778f);
            CameraCalProfile cal = CameraCalibration.GetCamera(cam);
            dists[i] = cal.K1;
            k2s[i] = cal.K2;
            Texture2D tex = camSig.GetFeed(cam);
            if (tex != null) { _liveBevMat.SetShaderParameter(names[i], tex); anyReady = true; }
            live[i] = tex != null && !camSig.GetFault(cam) ? 1.0f : 0.0f;
        }
        if (!anyReady) { _liveBevQuad.Visible = false; return false; }
        _liveBevMat.SetShaderParameter("cam_origin", origins);
        _liveBevMat.SetShaderParameter("cam_right", rights);
        _liveBevMat.SetShaderParameter("cam_up", ups);
        _liveBevMat.SetShaderParameter("cam_forward", forwards);
        _liveBevMat.SetShaderParameter("cam_lens", lenses);
        _liveBevMat.SetShaderParameter("cam_distortion", dists);
        _liveBevMat.SetShaderParameter("cam_k2", k2s);
        _liveBevMat.SetShaderParameter("cam_live", live);
        _liveBevMat.SetShaderParameter("car_half", half);
        _liveBevMat.SetShaderParameter("world_half", Size * 0.5f / Mathf.Max(1.0f, unit));
        _liveBevMat.SetShaderParameter("brightness", ViewState.Instance?.Settings?.CameraBrightness ?? 1.0f);
        _liveBevQuad.Visible = true;
        return true;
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

    /// <summary>A soft optical FOV beam from the active camera position, with subtle edge hairlines.</summary>
    private void DrawFieldOfView(Vector2 half)
    {
        Vector2[] origins = { new(0.0f, -half.Y), new(0.0f, half.Y), new(-half.X, -0.2f), new(half.X, -0.2f) };
        float[] facings = { -Mathf.Pi * 0.5f, Mathf.Pi * 0.5f, Mathf.Pi, 0.0f };
        Vector2 origin = origins[_activeCamera];
        float facing = facings[_activeCamera];
        var points = new Vector2[18];
        var colors = new Color[18];
        points[0] = ToPx(origin);
        colors[0] = new Color(Accent, 0.38f);
        for (int step = 0; step < 17; step++)
        {
            float angle = facing - 0.96f + 1.92f * step / 16.0f;
            points[step + 1] = ToPx(origin + new Vector2(Mathf.Cos(angle), Mathf.Sin(angle)) * MarginM);
            colors[step + 1] = new Color(Accent, 0.0f);
        }
        DrawPolygon(points, colors);
        DrawLine(points[0], points[1], new Color(Accent, 0.28f), 1.4f, true);
        DrawLine(points[0], points[17], new Color(Accent, 0.28f), 1.4f, true);
    }

    /// <summary>Predicted path of both vehicle edges rendered as a translucent ribbon + glowing rails.</summary>
    private void DrawPath(Vector2 half)
    {
        bool behind = _path == PathMode.Behind;
        if (_path == PathMode.ByGear) behind = SignalHub.Instance.Vehicle.Gear == Gear.Reverse;
        if (SignalHub.Instance.Camera.GetFault(behind ? Cam.Rear : Cam.Front)) return;
        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);
        float direction = behind ? 1.0f : -1.0f;
        const int count = 16;
        var leftPts = new Vector2[count];
        var rightPts = new Vector2[count];
        for (int step = 0; step < count; step++)
        {
            float travelled = MarginM * 0.84f * step / (count - 1);
            for (int sIdx = 0; sIdx < 2; sIdx++)
            {
                float side = sIdx == 0 ? -1.0f : 1.0f;
                var local = new Vector2(side * half.X, travelled);
                if (Mathf.Abs(wheelAngle) >= 0.004f)
                {
                    float radius = WheelbaseM / Mathf.Tan(wheelAngle);
                    float swept = travelled / radius;
                    local = new Vector2(-radius + (radius + side * half.X) * Mathf.Cos(swept), (radius + side * half.X) * Mathf.Sin(swept));
                }
                Vector2 pxPt = ToPx(new Vector2(local.X, direction * (half.Y + local.Y)));
                if (sIdx == 0) leftPts[step] = pxPt;
                else rightPts[step] = pxPt;
            }
        }
        for (int step = 0; step < count - 1; step++)
        {
            float t0 = (float)step / (count - 1);
            float t1 = (float)(step + 1) / (count - 1);
            var c0 = new Color(PathColor, Mathf.Lerp(0.22f, 0.02f, t0));
            var c1 = new Color(PathColor, Mathf.Lerp(0.22f, 0.02f, t1));
            DrawPolygon(new[] { leftPts[step], rightPts[step], rightPts[step + 1], leftPts[step + 1] }, new[] { c0, c0, c1, c1 });
        }
        foreach (Vector2[] pts in new[] { leftPts, rightPts })
        {
            for (int step = 0; step < count - 1; step++)
            {
                float fade = 1.0f - 0.78f * step / (count - 1);
                DrawLine(pts[step], pts[step + 1], new Color(PathColor, 0.25f * fade), 5.5f, true);
                DrawLine(pts[step], pts[step + 1], new Color(PathColor.Lerp(Colors.White, 0.32f), fade), 2.6f, true);
            }
        }
    }

    /// <summary>Translucent smoked-glass sonar bands on every side of the car with glowing active sectors.</summary>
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
            {
                float rPx = (0.25f + BandDistances[band]) * unit;
                float wPx = BandWidthM * unit;
                DrawArc(centre, rPx, from, to, 40, Track, wPx, true);
                DrawArc(centre, rPx - wPx * 0.46f, from, to, 40, TrackRim, 1.0f, true);
            }
            Light(centre, BandWithin(TrafficLimitsM, SignalHub.Instance.Sensor.GetCrossTrafficDistance(side)), from, to);
            if (side < 2)
            {
                int perBumper = SensorSignals.UltrasonicDistanceCount / 2;
                float slice = ArcHalfAngle * 2.0f / perBumper;
                float turn = side == 0 ? 1.0f : -1.0f;
                for (int slot = 0; slot < perBumper; slot++)
                {
                    float gap = 0.022f * turn;
                    float start = facings[side] + (slot * slice - ArcHalfAngle) * turn + gap;
                    float end = start + slice * turn - gap * 2.0f;
                    Light(centre, BandWithin(ParkingLimitsM, SignalHub.Instance.Sensor.GetUltrasonicDistance(side * perBumper + slot)), start, end);
                }
            }
        }
    }

    private void Light(Vector2 centre, int band, float from, float to)
    {
        if (band < 0) return;
        float unit = ScalePx();
        float rPx = (0.25f + BandDistances[band]) * unit;
        float wPx = BandWidthM * unit;
        for (int passIndex = 0; passIndex < GlowWidths.Length; passIndex++)
            DrawArc(centre, rPx, from, to, 24, new Color(Levels[band], GlowAlphas[passIndex]), wPx * GlowWidths[passIndex], true);
        Color lead = Levels[band].Lerp(Colors.White, 0.65f);
        DrawArc(centre, rPx - wPx * 0.36f, from, to, 24, new Color(lead, 0.96f), Mathf.Max(1.6f, wPx * 0.22f), true);
    }

    private static int BandWithin(float[] limits, float distanceM)
    {
        for (int band = 0; band < limits.Length; band++)
            if (distanceM < limits[band]) return band;
        return -1;
    }
}
