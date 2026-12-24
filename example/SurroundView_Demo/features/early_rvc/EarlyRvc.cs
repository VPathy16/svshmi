using Godot;

/// <summary>
/// Early rear camera (FMVSS 111): while SignalHub.Instance.Camera.EarlyRvc is true, the rear camera
/// fills the whole display with a zero-dependency static backing reticle.
/// </summary>
public partial class EarlyRvc : Control
{
    private Control _reticle;

    public override void _Ready()
    {
        _reticle = GetNodeOrNull<Control>("%Reticle");
        if (_reticle != null)
        {
            _reticle.Draw += OnReticleDraw;
            _reticle.Resized += _reticle.QueueRedraw;
        }
        SignalHub.Instance.Camera.EarlyRvcChanged += OnEarlyRvcChanged;
        SignalHub.Instance.Camera.FaultChanged += OnFaultChanged;
        OnEarlyRvcChanged(SignalHub.Instance.Camera.EarlyRvc);
        RefreshReticleVisibility();
    }

    public override void _ExitTree()
    {
        if (_reticle != null)
        {
            _reticle.Draw -= OnReticleDraw;
            _reticle.Resized -= _reticle.QueueRedraw;
        }
        if (SignalHub.Instance != null)
        {
            SignalHub.Instance.Camera.EarlyRvcChanged -= OnEarlyRvcChanged;
            SignalHub.Instance.Camera.FaultChanged -= OnFaultChanged;
        }
    }

    private void OnEarlyRvcChanged(bool value)
    {
        Visible = value;
        RefreshReticleVisibility();
    }

    private void OnFaultChanged(Cam cam, bool _faulted)
    {
        if (cam == Cam.Rear) RefreshReticleVisibility();
    }

    private void RefreshReticleVisibility()
    {
        if (_reticle == null) return;
        _reticle.Visible = Visible && !SignalHub.Instance.Camera.GetFault(Cam.Rear);
        if (_reticle.Visible) _reticle.QueueRedraw();
    }

    private void OnReticleDraw()
    {
        if (_reticle == null) return;
        Vector2 sz = _reticle.Size;
        if (sz.X < 32.0f || sz.Y < 32.0f) return;
        Vector2 bl = new(sz.X * 0.22f, sz.Y * 0.94f);
        Vector2 br = new(sz.X * 0.78f, sz.Y * 0.94f);
        Vector2 tl = new(sz.X * 0.37f, sz.Y * 0.60f);
        Vector2 tr = new(sz.X * 0.63f, sz.Y * 0.60f);
        (float T0, float T1, Color Col)[] zones =
        {
            (0.00f, 0.34f, new Color(0.98f, 0.28f, 0.30f, 0.90f)),
            (0.34f, 0.68f, new Color(0.96f, 0.75f, 0.26f, 0.88f)),
            (0.68f, 1.00f, new Color(0.22f, 0.88f, 0.58f, 0.86f)),
        };
        foreach (var z in zones)
        {
            Vector2 l0 = bl.Lerp(tl, z.T0), l1 = bl.Lerp(tl, z.T1);
            Vector2 r0 = br.Lerp(tr, z.T0), r1 = br.Lerp(tr, z.T1);
            _reticle.DrawLine(l0, l1, new Color(0.0f, 0.0f, 0.0f, 0.45f), 8.0f, true);
            _reticle.DrawLine(r0, r1, new Color(0.0f, 0.0f, 0.0f, 0.45f), 8.0f, true);
            _reticle.DrawLine(l0, l1, z.Col, 3.8f, true);
            _reticle.DrawLine(r0, r1, z.Col, 3.8f, true);
            Vector2 tickL = l1.Lerp(r1, 0.16f);
            Vector2 tickR = r1.Lerp(l1, 0.16f);
            _reticle.DrawLine(l1, tickL, z.Col, 3.2f, true);
            _reticle.DrawLine(r1, tickR, z.Col, 3.2f, true);
        }
    }
}
