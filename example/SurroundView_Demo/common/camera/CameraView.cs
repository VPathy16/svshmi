using Godot;

/// <summary>
/// Draws one camera feed from SignalHub.Instance.Camera, filling the control, with an
/// automotive high-contrast fault state and runtime brightness control.
/// </summary>
[GlobalClass]
public partial class CameraView : Control
{
    private static readonly string[] Names = { "Front", "Rear", "Left", "Right" };

    private Cam _cam = Cam.Front;
    private bool _mirrored;
    private Vector2 _focus = new(0.5f, 0.5f);

    /// <summary>Camera shown by this view.</summary>
    [Export]
    public Cam Cam
    {
        get => _cam;
        set
        {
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
        SignalHub.Instance.Camera.FeedChanged += OnFeedChanged;
        SignalHub.Instance.Camera.FaultChanged += OnFaultChanged;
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
        }
        if (ViewState.Instance?.Settings != null)
            ViewState.Instance.Settings.Changed -= QueueRedraw;
        Resized -= QueueRedraw;
    }

    private void OnFeedChanged(Cam index, Texture2D _value)
    {
        if (index == _cam) QueueRedraw();
    }

    private void OnFaultChanged(Cam index, bool _value)
    {
        if (index == _cam) QueueRedraw();
    }

    public override void _Draw()
    {
        var area = new Rect2(Vector2.Zero, Size);
        DrawRect(area, new Color(0.05f, 0.06f, 0.075f));
        var camera = SignalHub.Instance.Camera;
        Texture2D texture = camera.GetFeed(_cam);
        if (camera.GetFault(_cam))
            DrawFaultCard($"{Names[(int)_cam]} camera unavailable", "Check surroundings directly", new Color(0.95f, 0.34f, 0.32f));
        else if (texture == null)
            DrawFaultCard($"{Names[(int)_cam]} camera: no video signal", "Waiting for camera stream", new Color(0.9f, 0.68f, 0.24f));
        else
            DrawCover(texture, area);
    }

    private void DrawCover(Texture2D texture, Rect2 area)
    {
        Vector2 textureSize = texture.GetSize();
        if (textureSize.X <= 0.0f || textureSize.Y <= 0.0f) return;
        float zoom = Mathf.Max(area.Size.X / textureSize.X, area.Size.Y / textureSize.Y);
        Vector2 sourceSize = area.Size / zoom;
        var source = new Rect2((textureSize - sourceSize) * _focus, sourceSize);
        if (_mirrored)
            DrawSetTransform(new Vector2(area.Size.X, 0.0f), 0.0f, new Vector2(-1.0f, 1.0f));
        float level = ViewState.Instance?.Settings?.CameraBrightness ?? 1.0f;
        DrawTextureRectRegion(texture, area, source, new Color(level, level, level));
        DrawSetTransform(Vector2.Zero, 0.0f, Vector2.One);
    }

    private void DrawFaultCard(string title, string subtitle, Color accent)
    {
        Font font = GetThemeDefaultFont();
        int titleSize = Mathf.Max(13, Mathf.Min(GetThemeDefaultFontSize(), (int)(Size.Y * 0.14f)));
        int subSize = Mathf.Max(11, (int)(titleSize * 0.72f));
        Vector2 tDim = font.GetStringSize(title, HorizontalAlignment.Left, -1, titleSize);
        if (tDim.X > Size.X * 0.9f) return;
        Vector2 center = Size * 0.5f;
        float triR = Mathf.Clamp(Size.Y * 0.07f, 10.0f, 22.0f);
        if (Size.Y >= 110.0f)
        {
            float topY = center.Y - titleSize * 1.4f;
            Vector2[] pts =
            {
                new(center.X, topY - triR),
                new(center.X - triR * 1.05f, topY + triR * 0.8f),
                new(center.X + triR * 1.05f, topY + triR * 0.8f),
            };
            DrawColoredPolygon(pts, new Color(accent, 0.2f));
            DrawPolyline(new[] { pts[0], pts[1], pts[2], pts[0] }, accent, 2.0f, true);
        }
        var tOrigin = new Vector2(center.X - tDim.X * 0.5f, center.Y + font.GetAscent(titleSize) * 0.35f);
        DrawString(font, tOrigin, title, HorizontalAlignment.Left, -1, titleSize, new Color(0.97f, 0.95f, 0.95f));
        if (Size.Y >= 110.0f)
        {
            Vector2 sDim = font.GetStringSize(subtitle, HorizontalAlignment.Left, -1, subSize);
            if (sDim.X <= Size.X * 0.9f)
            {
                var sOrigin = new Vector2(center.X - sDim.X * 0.5f, tOrigin.Y + subSize * 1.45f);
                DrawString(font, sOrigin, subtitle, HorizontalAlignment.Left, -1, subSize, new Color(0.68f, 0.73f, 0.8f));
            }
        }
    }
}
