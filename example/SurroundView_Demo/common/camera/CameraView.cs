using Godot;

/// <summary>
/// Draws one camera feed from SignalHub.Instance.Camera (plus Curb Dual-Wheel Split &amp; Trailer Hitch Coupling Zoom),
/// with GLES 3.0 lens dewarp / 180-deg panorama support, smooth cross-dissolve, and high-contrast fault cards.
/// </summary>
[GlobalClass]
public partial class CameraView : Control
{
    private const string DewarpShaderPath = "res://common/camera/camera_dewarp.gdshader";
    private static readonly string[] Names = { "Front", "Rear", "Left", "Right" };

    private Cam _cam = Cam.Front;
    private Cam _prevCam = Cam.Front;
    private float _crossFade = 1.0f;
    private bool _mirrored;
    private bool _allowOpticsModes;
    private Vector2 _focus = new(0.5f, 0.5f);
    private ShaderMaterial _dewarpMat;
    private StyleBoxFlat _badgeBox;
    private readonly Vector2[] _triPts = new Vector2[3];
    private readonly Vector2[] _triLoop = new Vector2[4];

    /// <summary>Camera shown by this view.</summary>
    [Export]
    public Cam Cam
    {
        get => _cam;
        set
        {
            if (_cam == value) return;
            if (IsInsideTree() && IsVisibleInTree())
            {
                _prevCam = _cam;
                _crossFade = 0.0f;
                SetProcess(true);
            }
            else
            {
                _prevCam = value;
                _crossFade = 1.0f;
            }
            _cam = value;
            QueueRedraw();
        }
    }

    /// <summary>Flip the image left to right, as a mirror shows it.</summary>
    [Export]
    public bool Mirrored
    {
        get => _mirrored;
        set
        {
            _mirrored = value;
            QueueRedraw();
        }
    }

    /// <summary>Enables 2D Panorama 180-deg, Curb Dual-Wheel Split, and Trailer Hitch Zoom modes from ViewSettings.OpticsMode.</summary>
    [Export]
    public bool AllowOpticsModes
    {
        get => _allowOpticsModes;
        set
        {
            _allowOpticsModes = value;
            QueueRedraw();
        }
    }

    /// <summary>Which part of the frame stays in view when it is cropped: 0 keeps left/top, 1 right/bottom.</summary>
    [Export]
    public Vector2 Focus
    {
        get => _focus;
        set
        {
            _focus = value;
            QueueRedraw();
        }
    }

    public override void _Ready()
    {
        _prevCam = _cam;
        SetProcess(false);
        _badgeBox = new StyleBoxFlat
        {
            BgColor = new Color(0.03f, 0.04f, 0.06f, 0.84f),
            BorderColor = new Color(0.76f, 0.86f, 0.98f, 0.24f),
        };
        _badgeBox.SetBorderWidthAll(1);
        _badgeBox.SetCornerRadiusAll(8);
        if (ResourceLoader.Exists(DewarpShaderPath) && GD.Load<Shader>(DewarpShaderPath) is Shader sh)
            _dewarpMat = new ShaderMaterial { Shader = sh };

        SignalHub.Instance.Camera.FeedChanged += OnFeedChanged;
        SignalHub.Instance.Camera.FaultChanged += OnFaultChanged;
        SignalHub.Instance.Vehicle.SteeringAngleChanged += OnSteeringChanged;
        CameraCalibration.Changed += QueueRedraw;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed += QueueRedraw;
        Resized += QueueRedraw;
    }

    public override void _ExitTree()
    {
        if (SignalHub.Instance != null)
        {
            SignalHub.Instance.Camera.FeedChanged -= OnFeedChanged;
            SignalHub.Instance.Camera.FaultChanged -= OnFaultChanged;
            SignalHub.Instance.Vehicle.SteeringAngleChanged -= OnSteeringChanged;
        }
        CameraCalibration.Changed -= QueueRedraw;
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed -= QueueRedraw;
        Resized -= QueueRedraw;
    }

    private void OnSteeringChanged(float _angle)
    {
        if (_allowOpticsModes && (ViewState.Instance?.Settings?.OpticsMode ?? 0) == 3)
            QueueRedraw();
    }

    public override void _Process(double delta)
    {
        if (_crossFade >= 1.0f)
        {
            SetProcess(false);
            return;
        }
        _crossFade = Mathf.Min(1.0f, _crossFade + (float)(delta / 0.16));
        QueueRedraw();
        if (_crossFade >= 1.0f) SetProcess(false);
    }

    private void OnFeedChanged(Cam index, Texture2D _value)
    {
        int mode = _allowOpticsModes ? (ViewState.Instance?.Settings?.OpticsMode ?? 0) : 0;
        if (index == _cam || index == _prevCam || (mode == 2 && (index == Cam.Left || index == Cam.Right)) || (mode == 3 && index == Cam.Rear))
            QueueRedraw();
    }

    private void OnFaultChanged(Cam index, bool _value)
    {
        int mode = _allowOpticsModes ? (ViewState.Instance?.Settings?.OpticsMode ?? 0) : 0;
        if (index == _cam || (mode == 2 && (index == Cam.Left || index == Cam.Right)) || (mode == 3 && index == Cam.Rear))
            QueueRedraw();
    }

    public override void _Draw()
    {
        Material = null;
        var area = new Rect2(Vector2.Zero, Size);
        int mode = _allowOpticsModes ? (ViewState.Instance?.Settings?.OpticsMode ?? 0) : 0;
        if (mode == 2)
        {
            DrawRect(area, new Color(0.035f, 0.045f, 0.060f));
            DrawCurbSplit(area);
            return;
        }
        if (mode == 3)
        {
            DrawRect(area, new Color(0.035f, 0.045f, 0.060f));
            DrawHitchZoom(area);
            return;
        }

        var camera = SignalHub.Instance.Camera;
        Texture2D texture = camera.GetFeed(_cam);
        if (camera.GetFault(_cam))
        {
            DrawRect(area, new Color(0.035f, 0.045f, 0.060f));
            DrawFaultCard(area, $"{Names[(int)_cam]} camera unavailable", "Check surroundings directly", new Color(0.95f, 0.34f, 0.32f));
            return;
        }
        if (texture == null)
        {
            DrawRect(area, new Color(0.035f, 0.045f, 0.060f));
            DrawFaultCard(area, $"{Names[(int)_cam]} camera: no video signal", "Waiting for camera stream", new Color(0.9f, 0.68f, 0.24f));
            return;
        }

        if (_crossFade < 0.995f && _prevCam != _cam && !camera.GetFault(_prevCam))
        {
            Texture2D prevTex = camera.GetFeed(_prevCam);
            if (prevTex != null)
                DrawFeedRegion(prevTex, _prevCam, area, _focus, 1.0f, mode);
        }
        DrawFeedRegion(texture, _cam, area, _focus, _crossFade, mode);
    }

    private void DrawHitchZoom(Rect2 area)
    {
        Material = null;
        var camera = SignalHub.Instance.Camera;
        Texture2D tex = camera.GetFeed(Cam.Rear);
        if (camera.GetFault(Cam.Rear))
        {
            DrawFaultCard(area, "Rear hitch camera fault", "Check trailer coupling directly", new Color(0.95f, 0.34f, 0.32f));
            return;
        }
        if (tex == null)
        {
            DrawFaultCard(area, "Rear hitch camera waiting", "No video stream", new Color(0.9f, 0.68f, 0.24f));
            return;
        }

        Vector2 texSize = tex.GetSize();
        if (texSize.X <= 0.0f || texSize.Y <= 0.0f) return;
        float zoom = Mathf.Max(area.Size.X / texSize.X, area.Size.Y / texSize.Y) * 2.35f;
        Vector2 srcSize = area.Size / zoom;
        var srcPos = new Vector2(
            Mathf.Clamp((texSize.X - srcSize.X) * 0.50f, 0.0f, Mathf.Max(0.0f, texSize.X - srcSize.X)),
            Mathf.Clamp((texSize.Y - srcSize.Y) * 0.92f, 0.0f, Mathf.Max(0.0f, texSize.Y - srcSize.Y)));
        float level = ViewState.Instance?.Settings?.CameraBrightness ?? 1.0f;
        DrawTextureRectRegion(tex, area, new Rect2(srcPos, srcSize), new Color(level, level, level, 1.0f));

        float steerNorm = Mathf.Clamp(SignalHub.Instance.Vehicle.SteeringAngle / 540.0f, -1.0f, 1.0f);
        Vector2 ball = new(area.Size.X * 0.5f, area.Size.Y * 0.84f);
        Color sapphire = new(0.38f, 0.76f, 1.0f, 0.94f);
        Color emerald = new(0.20f, 0.92f, 0.60f, 0.92f);

        // Steering-driven hitch coupler docking spine
        const int segs = 20;
        Vector2 prev = ball;
        for (int i = 1; i <= segs; i++)
        {
            float t = (float)i / segs;
            Vector2 pt = new(
                ball.X + steerNorm * area.Size.X * 0.20f * t * t,
                Mathf.Lerp(ball.Y, area.Size.Y * 0.26f, t));
            DrawLine(prev, pt, new Color(0.01f, 0.02f, 0.03f, 0.48f), 6.5f, true);
            DrawLine(prev, pt, new Color(sapphire.R, sapphire.G, sapphire.B, Mathf.Lerp(0.95f, 0.35f, t)), 2.8f, true);
            prev = pt;
        }

        // Precision coupling distance rungs (10 CM Ruby / 25 CM Amber / 50 CM Emerald)
        (float T, string Tag, Color Col)[] rungs =
        {
            (0.22f, "10 CM", new Color(1.0f, 0.28f, 0.30f, 0.94f)),
            (0.50f, "25 CM", new Color(1.0f, 0.76f, 0.20f, 0.92f)),
            (0.82f, "50 CM", emerald),
        };
        Font font = GetThemeDefaultFont();
        int fsize = Mathf.Max(11, (int)(area.Size.Y * 0.020f));
        foreach (var r in rungs)
        {
            float cx = ball.X + steerNorm * area.Size.X * 0.20f * r.T * r.T;
            float cy = Mathf.Lerp(ball.Y, area.Size.Y * 0.26f, r.T);
            float halfSpan = Mathf.Lerp(56.0f, 34.0f, r.T);
            DrawLine(new Vector2(cx - halfSpan, cy), new Vector2(cx + halfSpan, cy), new Color(0.01f, 0.02f, 0.03f, 0.50f), 5.0f, true);
            DrawLine(new Vector2(cx - halfSpan, cy), new Vector2(cx + halfSpan, cy), r.Col, 2.4f, true);
            DrawString(font, new Vector2(cx + halfSpan + 10.0f, cy + fsize * 0.35f), r.Tag, HorizontalAlignment.Left, -1, fsize, r.Col);
        }

        // Tow-ball bullseye coupling lock ring
        DrawArc(ball, 34.0f, 0.0f, Mathf.Tau, 48, new Color(0.01f, 0.02f, 0.03f, 0.55f), 6.0f, true);
        DrawArc(ball, 34.0f, 0.0f, Mathf.Tau, 48, sapphire, 2.4f, true);
        DrawArc(ball, 14.0f, 0.0f, Mathf.Tau, 32, emerald, 2.2f, true);
        DrawCircle(ball, 3.8f, Colors.White);
        DrawLine(ball + new Vector2(-52.0f, 0.0f), ball + new Vector2(-20.0f, 0.0f), sapphire, 2.0f, true);
        DrawLine(ball + new Vector2(20.0f, 0.0f), ball + new Vector2(52.0f, 0.0f), sapphire, 2.0f, true);

        const string badge = "TRAILER HITCH  ·  2.4× COUPLING ZOOM";
        int bSize = Mathf.Max(12, (int)(area.Size.Y * 0.021f));
        Vector2 dim = font.GetStringSize(badge, HorizontalAlignment.Left, -1, bSize);
        var pad = new Vector2(12.0f, 6.0f);
        var bRect = new Rect2(new Vector2(16.0f, 16.0f), dim + pad * 2.0f);
        DrawStyleBox(_badgeBox, bRect);
        DrawString(font, bRect.Position + new Vector2(pad.X, pad.Y + bSize * 0.82f), badge, HorizontalAlignment.Left, -1, bSize, new Color(0.92f, 0.96f, 1.0f, 0.96f));
    }

    private void DrawCurbSplit(Rect2 area)
    {
        Material = null;
        float mid = Mathf.Floor(area.Size.X * 0.5f);
        var leftRect = new Rect2(0.0f, 0.0f, mid - 2.0f, area.Size.Y);
        var rightRect = new Rect2(mid + 2.0f, 0.0f, area.Size.X - mid - 2.0f, area.Size.Y);
        var camera = SignalHub.Instance.Camera;

        DrawCurbPane(camera, Cam.Left, leftRect, new Vector2(0.56f, 0.78f), "LEFT WHEEL  ·  CURB", true);
        DrawCurbPane(camera, Cam.Right, rightRect, new Vector2(0.44f, 0.78f), "RIGHT WHEEL  ·  CURB", false);

        // Machined brushed-titanium center divider pillar
        DrawRect(new Rect2(mid - 2.0f, 0.0f, 4.0f, area.Size.Y), new Color(0.02f, 0.025f, 0.035f, 0.96f));
        DrawLine(new Vector2(mid - 2.0f, 0.0f), new Vector2(mid - 2.0f, area.Size.Y), new Color(0.72f, 0.84f, 0.98f, 0.28f), 1.0f);
        DrawLine(new Vector2(mid + 2.0f, 0.0f), new Vector2(mid + 2.0f, area.Size.Y), new Color(0.72f, 0.84f, 0.98f, 0.28f), 1.0f);
    }

    private void DrawCurbPane(CameraSignals camera, Cam sideCam, Rect2 pane, Vector2 focus, string badge, bool isLeft)
    {
        Texture2D tex = camera.GetFeed(sideCam);
        if (camera.GetFault(sideCam))
        {
            DrawFaultCard(pane, $"{Names[(int)sideCam]} curb camera fault", "Check wheel clearance", new Color(0.95f, 0.34f, 0.32f));
            return;
        }
        if (tex == null)
        {
            DrawFaultCard(pane, $"{Names[(int)sideCam]} camera waiting", "No video stream", new Color(0.9f, 0.68f, 0.24f));
            return;
        }
        DrawCoverDirect(tex, pane, focus, 1.0f);

        // Laser-etched rim-saver curb clearance gauge lines (0.15 m Ruby / 0.30 m Amber / 0.50 m Emerald)
        float baseY = pane.Position.Y + pane.Size.Y * 0.82f;
        float topY = pane.Position.Y + pane.Size.Y * 0.44f;
        float edgeX = isLeft ? pane.Position.X + pane.Size.X * 0.74f : pane.Position.X + pane.Size.X * 0.26f;
        float dir = isLeft ? -1.0f : 1.0f;
        Color[] gaugeCols = { new(1.0f, 0.26f, 0.30f, 0.92f), new(1.0f, 0.74f, 0.18f, 0.88f), new(0.18f, 0.90f, 0.56f, 0.84f) };
        float[] offsets = { 0.0f, pane.Size.X * 0.14f, pane.Size.X * 0.28f };
        for (int i = 0; i < 3; i++)
        {
            float x0 = edgeX + dir * offsets[i];
            float x1 = x0 + dir * pane.Size.X * 0.04f;
            DrawLine(new Vector2(x0, baseY), new Vector2(x1, topY), new Color(0.01f, 0.02f, 0.03f, 0.45f), 5.0f, true);
            DrawLine(new Vector2(x0, baseY), new Vector2(x1, topY), gaugeCols[i], 2.4f, true);
        }

        Font font = GetThemeDefaultFont();
        int fsize = Mathf.Max(11, (int)(pane.Size.Y * 0.022f));
        Vector2 dim = font.GetStringSize(badge, HorizontalAlignment.Left, -1, fsize);
        var pad = new Vector2(10.0f, 5.0f);
        var bRect = new Rect2(pane.Position + new Vector2(14.0f, 14.0f), dim + pad * 2.0f);
        DrawStyleBox(_badgeBox, bRect);
        DrawString(font, bRect.Position + new Vector2(pad.X, pad.Y + fsize * 0.82f), badge, HorizontalAlignment.Left, -1, fsize, new Color(0.92f, 0.96f, 1.0f, 0.95f));
    }

    private void DrawFeedRegion(Texture2D texture, Cam cam, Rect2 area, Vector2 focus, float alpha, int opticMode)
    {
        CameraCalProfile cal = CameraCalibration.GetCamera(cam);
        bool needsShader = _dewarpMat != null && (opticMode == 1
            || Mathf.Abs(cal.K1) > 0.0005f
            || Mathf.Abs(cal.K2) > 0.0005f
            || Mathf.Abs(cal.RollDeg) > 0.01f
            || Mathf.Abs(cal.PrincipalX) > 0.0005f
            || Mathf.Abs(cal.PrincipalY) > 0.0005f);

        if (!needsShader)
        {
            Material = null;
            DrawCoverDirect(texture, area, focus, alpha);
            return;
        }

        Vector2 texSz = texture.GetSize();
        if (texSz.X <= 0.0f || texSz.Y <= 0.0f) return;
        float zoom = Mathf.Max(area.Size.X / texSz.X, area.Size.Y / texSz.Y);
        Vector2 srcSz = area.Size / zoom;
        Vector2 srcPos = (texSz - srcSz) * focus;
        Vector2 uvPos = srcPos / texSz;
        Vector2 uvSize = srcSz / texSz;
        if (opticMode == 1)
        {
            uvPos.X = 0.0f;
            uvSize.X = 1.0f;
            uvPos.Y = Mathf.Clamp(uvPos.Y * 0.65f, 0.0f, 0.25f);
            uvSize.Y = Mathf.Clamp(1.0f - uvPos.Y * 2.0f, 0.5f, 1.0f);
        }
        float level = ViewState.Instance?.Settings?.CameraBrightness ?? 1.0f;

        _dewarpMat.SetShaderParameter("source_uv_pos", uvPos);
        _dewarpMat.SetShaderParameter("source_uv_size", uvSize);
        _dewarpMat.SetShaderParameter("k1", -cal.K1);
        _dewarpMat.SetShaderParameter("k2", -cal.K2);
        _dewarpMat.SetShaderParameter("principal_offset", new Vector2(cal.PrincipalX, cal.PrincipalY));
        _dewarpMat.SetShaderParameter("roll_rad", Mathf.DegToRad(-cal.RollDeg));
        _dewarpMat.SetShaderParameter("optic_mode", opticMode);
        _dewarpMat.SetShaderParameter("brightness", level);
        _dewarpMat.SetShaderParameter("mirrored", _mirrored ? 1.0f : 0.0f);
        _dewarpMat.SetShaderParameter("alpha_mul", alpha);
        Material = _dewarpMat;
        DrawTextureRect(texture, area, false, new Color(1.0f, 1.0f, 1.0f, alpha));
    }

    private void DrawCoverDirect(Texture2D texture, Rect2 area, Vector2 focus, float alpha)
    {
        Vector2 textureSize = texture.GetSize();
        if (textureSize.X <= 0.0f || textureSize.Y <= 0.0f) return;
        float zoom = Mathf.Max(area.Size.X / textureSize.X, area.Size.Y / textureSize.Y);
        Vector2 sourceSize = area.Size / zoom;
        var source = new Rect2((textureSize - sourceSize) * focus, sourceSize);
        if (_mirrored)
            DrawSetTransform(new Vector2(area.Position.X * 2.0f + area.Size.X, 0.0f), 0.0f, new Vector2(-1.0f, 1.0f));
        float level = ViewState.Instance?.Settings?.CameraBrightness ?? 1.0f;
        DrawTextureRectRegion(texture, area, source, new Color(level, level, level, alpha));
        if (_mirrored)
            DrawSetTransform(Vector2.Zero, 0.0f, Vector2.One);
    }

    private void DrawFaultCard(Rect2 area, string title, string subtitle, Color accent)
    {
        Material = null;
        Font font = GetThemeDefaultFont();
        int titleSize = Mathf.Max(13, Mathf.Min(GetThemeDefaultFontSize(), (int)(area.Size.Y * 0.14f)));
        int subSize = Mathf.Max(11, (int)(titleSize * 0.72f));
        Vector2 tDim = font.GetStringSize(title, HorizontalAlignment.Left, -1, titleSize);
        if (tDim.X > area.Size.X * 0.92f) return;
        Vector2 center = area.Position + area.Size * 0.5f;
        float triR = Mathf.Clamp(area.Size.Y * 0.07f, 10.0f, 22.0f);
        if (area.Size.Y >= 110.0f)
        {
            float topY = center.Y - titleSize * 1.4f;
            _triPts[0] = new Vector2(center.X, topY - triR);
            _triPts[1] = new Vector2(center.X - triR * 1.05f, topY + triR * 0.8f);
            _triPts[2] = new Vector2(center.X + triR * 1.05f, topY + triR * 0.8f);
            _triLoop[0] = _triPts[0];
            _triLoop[1] = _triPts[1];
            _triLoop[2] = _triPts[2];
            _triLoop[3] = _triPts[0];
            DrawColoredPolygon(_triPts, new Color(accent, 0.2f));
            DrawPolyline(_triLoop, accent, 2.0f, true);
        }
        var tOrigin = new Vector2(center.X - tDim.X * 0.5f, center.Y + font.GetAscent(titleSize) * 0.35f);
        DrawString(font, tOrigin, title, HorizontalAlignment.Left, -1, titleSize, new Color(0.97f, 0.95f, 0.95f));
        if (area.Size.Y >= 110.0f)
        {
            Vector2 sDim = font.GetStringSize(subtitle, HorizontalAlignment.Left, -1, subSize);
            if (sDim.X <= area.Size.X * 0.92f)
            {
                var sOrigin = new Vector2(center.X - sDim.X * 0.5f, tOrigin.Y + subSize * 1.45f);
                DrawString(font, sOrigin, subtitle, HorizontalAlignment.Left, -1, subSize, new Color(0.68f, 0.73f, 0.8f));
            }
        }
    }
}
