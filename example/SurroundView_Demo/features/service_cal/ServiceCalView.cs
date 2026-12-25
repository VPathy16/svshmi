using Godot;

/// <summary>
/// On-target EOL Factory &amp; Dealership 4-Point Touchscreen Camera Calibration Console.
/// Operators drag four floor-mat target reticles over the live camera feed to solve
/// 6-DoF extrinsics + Kannala-Brandt radial distortion and persist user://camera_calibration.json.
/// </summary>
public partial class ServiceCalView : Control
{
    private const float CarLengthM = 4.6f;
    private const float CarWidthM = 1.9f;
    private static readonly string[] CamLabels = { "FRONT", "REAR", "LEFT", "RIGHT" };
    private static readonly string[] CornerTags = { "1 · NL", "2 · NR", "3 · FR", "4 · FL" };

    private CameraView _camView;
    private Control _pad;
    private Label _statusLabel;
    private Label _metricsLabel;
    private Button[] _camBtns;
    private Button _solveBtn;
    private Button _saveBtn;
    private Button _resetBtn;
    private Button _closeBtn;

    private Cam _activeCam = Cam.Front;
    private Vector2[] _cornersUv = new Vector2[4];
    private int _dragIndex = -1;
    private float _lastRmsePx;
    private bool _lastConverged = true;

    public override void _Ready()
    {
        _camView = GetNode<CameraView>("%CalCameraView");
        _pad = GetNode<Control>("%CalPad");
        _statusLabel = GetNode<Label>("%SolveStatus");
        _metricsLabel = GetNode<Label>("%CalMetricsLabel");
        _camBtns = new[]
        {
            GetNode<Button>("%CamBtn0"),
            GetNode<Button>("%CamBtn1"),
            GetNode<Button>("%CamBtn2"),
            GetNode<Button>("%CamBtn3"),
        };
        _solveBtn = GetNode<Button>("%SolveBtn");
        _saveBtn = GetNode<Button>("%SaveCalBtn");
        _resetBtn = GetNode<Button>("%ResetCalBtn");
        _closeBtn = GetNode<Button>("%CloseCalBtn");

        for (int i = 0; i < _camBtns.Length; i++)
        {
            int camIdx = i;
            _camBtns[i].Pressed += () => SelectCamera((Cam)camIdx);
        }
        _solveBtn.Pressed += RunSolveFromHandles;
        _saveBtn.Pressed += OnSavePressed;
        _resetBtn.Pressed += OnResetPressed;
        _closeBtn.Pressed += OnClosePressed;

        _pad.Draw += OnPadDraw;
        _pad.GuiInput += OnPadGuiInput;
        _pad.Resized += _pad.QueueRedraw;
        CameraCalibration.Changed += RefreshMetrics;

        SelectCamera(Cam.Front);
    }

    public override void _ExitTree()
    {
        if (_pad != null)
        {
            _pad.Draw -= OnPadDraw;
            _pad.GuiInput -= OnPadGuiInput;
            _pad.Resized -= _pad.QueueRedraw;
        }
        CameraCalibration.Changed -= RefreshMetrics;
        if (_solveBtn != null) _solveBtn.Pressed -= RunSolveFromHandles;
        if (_saveBtn != null) _saveBtn.Pressed -= OnSavePressed;
        if (_resetBtn != null) _resetBtn.Pressed -= OnResetPressed;
        if (_closeBtn != null) _closeBtn.Pressed -= OnClosePressed;
    }

    public void SelectCamera(Cam cam)
    {
        _activeCam = cam;
        _dragIndex = -1;
        if (_camView != null) _camView.Cam = cam;
        for (int i = 0; i < _camBtns.Length; i++)
            _camBtns[i].SetPressedNoSignal(i == (int)cam);
        CameraCalProfile cal = CameraCalibration.GetCamera(cam);
        _cornersUv = HomographyCalibrator.ProjectQuadToUv(cam, cal, CarLengthM, CarWidthM);
        _lastRmsePx = 0.0f;
        _lastConverged = true;
        UpdateStatusText($"READY  ·  {CamLabels[(int)cam]} TARGET MAT", new Color(0.35f, 0.78f, 1.0f));
        RefreshMetrics();
        _pad?.QueueRedraw();
    }

    public CalSolveResult SetObservedQuadAndSolve(Vector2[] observedUvs)
    {
        if (observedUvs != null && observedUvs.Length >= 4)
        {
            for (int i = 0; i < 4; i++)
                _cornersUv[i] = new Vector2(Mathf.Clamp(observedUvs[i].X, 0.04f, 0.96f), Mathf.Clamp(observedUvs[i].Y, 0.06f, 0.96f));
        }
        return SolveAndApply();
    }

    private void RunSolveFromHandles() => SolveAndApply();

    private CalSolveResult SolveAndApply()
    {
        CameraCalProfile seed = CameraCalibration.GetCamera(_activeCam);
        CalSolveResult res = HomographyCalibrator.SolveFromQuad(_activeCam, seed, _cornersUv, CarLengthM, CarWidthM);
        _lastRmsePx = res.RmsePx;
        _lastConverged = res.Converged;
        CameraCalibration.SetCamera(_activeCam, res.Profile);
        Color col = res.Converged ? new Color(0.26f, 0.92f, 0.62f) : new Color(1.0f, 0.74f, 0.24f);
        string badge = res.Converged ? "CONVERGED" : "HIGH RESIDUAL";
        UpdateStatusText($"{badge}  ·  RMSE {res.RmsePx:0.00} PX", col);
        RefreshMetrics();
        _pad?.QueueRedraw();
        return res;
    }

    private void OnSavePressed()
    {
        Error err = CameraCalibration.SaveOverride();
        if (err == Error.Ok)
            UpdateStatusText("SAVED  ·  user://camera_calibration.json", new Color(0.26f, 0.92f, 0.62f));
        else
            UpdateStatusText($"SAVE ERROR  ·  {err}", new Color(1.0f, 0.38f, 0.36f));
    }

    private void OnResetPressed()
    {
        CameraCalibration.ResetOverrides();
        SelectCamera(_activeCam);
        UpdateStatusText("FACTORY CALIBRATION RESTORED", new Color(0.35f, 0.78f, 1.0f));
    }

    private static void OnClosePressed() => ViewState.Instance?.SetServiceCalibrationOpen(false);

    private void UpdateStatusText(string text, Color color)
    {
        if (_statusLabel == null) return;
        _statusLabel.Text = text;
        _statusLabel.AddThemeColorOverride("font_color", color);
    }

    private void RefreshMetrics()
    {
        if (_metricsLabel == null) return;
        CameraCalProfile p = CameraCalibration.GetCamera(_activeCam);
        Vector2[] mat = HomographyCalibrator.DefaultTargetQuadMeters(_activeCam, CarLengthM, CarWidthM);
        _metricsLabel.Text =
            $"CAMERA       {CamLabels[(int)_activeCam]} ({(int)_activeCam})\n" +
            $"HEIGHT       {p.HeightM:0.00} m\n" +
            $"PITCH        {p.PitchDeg:0.00}°\n" +
            $"ROLL         {p.RollDeg:+0.00;-0.00;0.00}°\n" +
            $"YAW OFFSET   {p.YawOffsetDeg:+0.00;-0.00;0.00}°\n" +
            $"HORIZ FOV    {p.FovDeg:0.0}°\n" +
            $"RADIAL K1    {p.K1:+0.000;-0.000;0.000}\n" +
            $"RADIAL K2    {p.K2:+0.000;-0.000;0.000}\n" +
            $"RESIDUAL     {_lastRmsePx:0.00} px ({(_lastConverged ? "OK" : "CHECK")})\n\n" +
            $"TARGET FLOOR MAT (Y = 0 m)\n" +
            $"  NL ({mat[0].X:+0.00;-0.00}, {mat[0].Y:+0.00;-0.00}) m\n" +
            $"  NR ({mat[1].X:+0.00;-0.00}, {mat[1].Y:+0.00;-0.00}) m\n" +
            $"  FR ({mat[2].X:+0.00;-0.00}, {mat[2].Y:+0.00;-0.00}) m\n" +
            $"  FL ({mat[3].X:+0.00;-0.00}, {mat[3].Y:+0.00;-0.00}) m";
    }

    private void OnPadGuiInput(InputEvent @event)
    {
        if (_pad == null || _pad.Size.X < 16.0f || _pad.Size.Y < 16.0f) return;
        Vector2 sz = _pad.Size;

        if (@event is InputEventMouseButton mb && mb.ButtonIndex == MouseButton.Left)
        {
            if (mb.Pressed)
            {
                _dragIndex = PickHandle(mb.Position, sz);
                if (_dragIndex >= 0) _pad.AcceptEvent();
            }
            else if (_dragIndex >= 0)
            {
                _dragIndex = -1;
                SolveAndApply();
                _pad.AcceptEvent();
            }
        }
        else if (@event is InputEventMouseMotion mm && _dragIndex >= 0)
        {
            MoveHandle(_dragIndex, mm.Position, sz);
            _pad.AcceptEvent();
        }
        else if (@event is InputEventScreenTouch st)
        {
            if (st.Pressed)
            {
                _dragIndex = PickHandle(st.Position, sz);
                if (_dragIndex >= 0) _pad.AcceptEvent();
            }
            else if (_dragIndex >= 0)
            {
                _dragIndex = -1;
                SolveAndApply();
                _pad.AcceptEvent();
            }
        }
        else if (@event is InputEventScreenDrag sd && _dragIndex >= 0)
        {
            MoveHandle(_dragIndex, sd.Position, sz);
            _pad.AcceptEvent();
        }
    }

    private int PickHandle(Vector2 posPx, Vector2 sz)
    {
        int best = -1;
        float bestDist = 42.0f;
        for (int i = 0; i < 4; i++)
        {
            Vector2 hPx = _cornersUv[i] * sz;
            float d = hPx.DistanceTo(posPx);
            if (d < bestDist)
            {
                bestDist = d;
                best = i;
            }
        }
        return best;
    }

    private void MoveHandle(int idx, Vector2 posPx, Vector2 sz)
    {
        _cornersUv[idx] = new Vector2(
            Mathf.Clamp(posPx.X / sz.X, 0.04f, 0.96f),
            Mathf.Clamp(posPx.Y / sz.Y, 0.06f, 0.96f));
        _pad.QueueRedraw();
    }

    private void OnPadDraw()
    {
        Vector2 sz = _pad.Size;
        if (sz.X < 32.0f || sz.Y < 32.0f) return;

        Color sapphire = new(0.35f, 0.75f, 1.0f);
        Color emerald = new(0.24f, 0.90f, 0.60f);
        Color amber = new(1.0f, 0.74f, 0.20f);

        // Reprojected 5x5 ground floor-mat grid using current solved 6-DoF + Kannala-Brandt pose
        CameraCalProfile cal = CameraCalibration.GetCamera(_activeCam);
        Vector2[] mat = HomographyCalibrator.DefaultTargetQuadMeters(_activeCam, CarLengthM, CarWidthM);
        const int gridN = 5;
        var gridPx = new Vector2[gridN + 1, gridN + 1];
        var gridOk = new bool[gridN + 1, gridN + 1];
        for (int iu = 0; iu <= gridN; iu++)
        {
            float fu = (float)iu / gridN;
            Vector2 nearPt = mat[0].Lerp(mat[1], fu);
            Vector2 farPt = mat[3].Lerp(mat[2], fu);
            for (int iv = 0; iv <= gridN; iv++)
            {
                float fv = (float)iv / gridN;
                Vector2 worldXz = nearPt.Lerp(farPt, fv);
                if (HomographyCalibrator.TryProjectGroundToUv(worldXz, _activeCam, cal, CarLengthM, CarWidthM, out Vector2 uv))
                {
                    gridPx[iu, iv] = uv * sz;
                    gridOk[iu, iv] = true;
                }
            }
        }

        for (int iu = 0; iu <= gridN; iu++)
        {
            for (int iv = 0; iv < gridN; iv++)
            {
                if (gridOk[iu, iv] && gridOk[iu, iv + 1])
                    _pad.DrawLine(gridPx[iu, iv], gridPx[iu, iv + 1], new Color(sapphire, iu == 0 || iu == gridN ? 0.85f : 0.44f), iu == 0 || iu == gridN ? 2.2f : 1.3f, true);
            }
        }
        for (int iv = 0; iv <= gridN; iv++)
        {
            for (int iu = 0; iu < gridN; iu++)
            {
                if (gridOk[iu, iv] && gridOk[iu + 1, iv])
                    _pad.DrawLine(gridPx[iu, iv], gridPx[iu + 1, iv], new Color(sapphire, iv == 0 || iv == gridN ? 0.85f : 0.44f), iv == 0 || iv == gridN ? 2.2f : 1.3f, true);
            }
        }

        // Observed operator target quad
        var quadPx = new Vector2[4];
        for (int i = 0; i < 4; i++) quadPx[i] = _cornersUv[i] * sz;
        _pad.DrawColoredPolygon(quadPx, new Color(sapphire.R, sapphire.G, sapphire.B, 0.08f));
        for (int i = 0; i < 4; i++)
        {
            Vector2 a = quadPx[i];
            Vector2 b = quadPx[(i + 1) % 4];
            _pad.DrawLine(a, b, new Color(0.0f, 0.0f, 0.0f, 0.55f), 4.4f, true);
            _pad.DrawLine(a, b, new Color(emerald, 0.92f), 2.0f, true);
        }

        // Optical center principal crosshair
        Vector2 centerPx = sz * 0.5f + new Vector2(cal.PrincipalX, cal.PrincipalY) * sz * 0.5f;
        _pad.DrawLine(centerPx + new Vector2(-12.0f, 0.0f), centerPx + new Vector2(12.0f, 0.0f), new Color(1.0f, 1.0f, 1.0f, 0.45f), 1.4f, true);
        _pad.DrawLine(centerPx + new Vector2(0.0f, -12.0f), centerPx + new Vector2(0.0f, 12.0f), new Color(1.0f, 1.0f, 1.0f, 0.45f), 1.4f, true);

        // 4 Draggable Target Reticles
        Font font = GetThemeDefaultFont();
        int fsize = Mathf.Max(12, (int)(sz.Y * 0.024f));
        for (int i = 0; i < 4; i++)
        {
            Vector2 p = quadPx[i];
            bool active = _dragIndex == i;
            Color ring = active ? amber : emerald;
            _pad.DrawCircle(p, active ? 22.0f : 17.0f, new Color(0.02f, 0.04f, 0.07f, 0.72f));
            _pad.DrawArc(p, active ? 21.0f : 16.0f, 0.0f, Mathf.Tau, 28, ring, 2.4f, true);
            _pad.DrawLine(p + new Vector2(-10.0f, 0.0f), p + new Vector2(10.0f, 0.0f), new Color(ring, 0.85f), 1.5f, true);
            _pad.DrawLine(p + new Vector2(0.0f, -10.0f), p + new Vector2(0.0f, 10.0f), new Color(ring, 0.85f), 1.5f, true);
            _pad.DrawCircle(p, 3.6f, Colors.White);

            string tag = CornerTags[i];
            Vector2 tdim = font.GetStringSize(tag, HorizontalAlignment.Left, -1, fsize);
            var pillRect = new Rect2(p + new Vector2(18.0f, -fsize * 0.8f - 4.0f), new Vector2(tdim.X + 14.0f, fsize + 8.0f));
            if (pillRect.End.X > sz.X - 8.0f) pillRect.Position = new Vector2(p.X - 18.0f - pillRect.Size.X, pillRect.Position.Y);
            _pad.DrawRect(pillRect, new Color(0.03f, 0.05f, 0.08f, 0.88f));
            _pad.DrawRect(pillRect, new Color(ring, 0.65f), false, 1.2f);
            _pad.DrawString(font, pillRect.Position + new Vector2(7.0f, fsize + 1.0f), tag, HorizontalAlignment.Left, -1, fsize, Colors.White);
        }
    }
}
