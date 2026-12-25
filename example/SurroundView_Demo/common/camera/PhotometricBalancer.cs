using Godot;

/// <summary>
/// Closed-loop 4-camera photometric seam auto-exposure &amp; white-balance equalizer.
/// Solves per-camera RGB exposure gains across the four diagonal ground overlap zones
/// (Front-Left, Front-Right, Rear-Left, Rear-Right) with damped log-space Gauss-Seidel iterations.
/// </summary>
public static class PhotometricBalancer
{
    public const float MinGain = 0.72f;
    public const float MaxGain = 1.38f;
    private static readonly (int CamA, int CamB)[] Pairs = { (0, 2), (0, 3), (1, 2), (1, 3) };

    /// <summary>Pure deterministic solver from measured RGB means in the 4 diagonal overlap zones.</summary>
    public static void SolveFromOverlapMeans(Vector3[] meansA, Vector3[] meansB, bool[] pairValid, Vector3[] outGains)
    {
        if (outGains == null || outGains.Length < 4) return;
        for (int c = 0; c < 4; c++) outGains[c] = Vector3.One;
        if (meansA == null || meansB == null || meansA.Length < 4 || meansB.Length < 4) return;

        for (int ch = 0; ch < 3; ch++)
        {
            float[] logG = new float[4];
            for (int iter = 0; iter < 8; iter++)
            {
                for (int cam = 0; cam < 4; cam++)
                {
                    float sumTarget = 0.0f;
                    float weight = 0.14f; // Tikhonov regularization toward unity gain
                    for (int p = 0; p < 4; p++)
                    {
                        if (pairValid != null && p < pairValid.Length && !pairValid[p]) continue;
                        var (a, b) = Pairs[p];
                        if (a != cam && b != cam) continue;
                        float ma = Mathf.Max(0.02f, Channel(meansA[p], ch));
                        float mb = Mathf.Max(0.02f, Channel(meansB[p], ch));
                        if (a == cam)
                            sumTarget += logG[b] + Mathf.Log(mb / ma);
                        else
                            sumTarget += logG[a] + Mathf.Log(ma / mb);
                        weight += 1.0f;
                    }
                    logG[cam] = sumTarget / weight;
                }
                float meanLog = (logG[0] + logG[1] + logG[2] + logG[3]) * 0.25f;
                for (int cam = 0; cam < 4; cam++) logG[cam] -= meanLog;
            }
            for (int cam = 0; cam < 4; cam++)
            {
                float g = Mathf.Clamp(Mathf.Exp(logG[cam]), MinGain, MaxGain);
                outGains[cam] = SetChannel(outGains[cam], ch, g);
            }
        }
    }

    /// <summary>
    /// Samples the 4 overlap zones from live camera textures (safely guarding GPU ExternalTextures where GetImage() is null)
    /// and smooths the solved RGB gains into smoothedGains[0..3].
    /// </summary>
    public static bool UpdateFromFeeds(
        Texture2D[] feeds,
        bool[] live,
        float carLengthM,
        float carWidthM,
        Vector3[] smoothedGains,
        float lerpFactor = 0.25f)
    {
        if (smoothedGains == null || smoothedGains.Length < 4) return false;
        if (feeds == null || feeds.Length < 4) return false;

        var images = new Image[4];
        for (int i = 0; i < 4; i++)
        {
            if (live != null && i < live.Length && !live[i]) continue;
            Texture2D tex = feeds[i];
            if (tex == null) continue;
            Image img = tex.GetImage();
            if (img != null && !img.IsEmpty())
                images[i] = img;
        }

        Vector2[] zones =
        {
            new(-carWidthM * 0.68f, -carLengthM * 0.62f),
            new( carWidthM * 0.68f, -carLengthM * 0.62f),
            new(-carWidthM * 0.68f,  carLengthM * 0.62f),
            new( carWidthM * 0.68f,  carLengthM * 0.62f),
        };

        var meansA = new Vector3[4];
        var meansB = new Vector3[4];
        var valid = new bool[4];
        bool anyPair = false;

        for (int p = 0; p < 4; p++)
        {
            var (ca, cb) = Pairs[p];
            if (images[ca] == null || images[cb] == null) continue;
            if (!SampleGroundPatch(images[ca], (Cam)ca, zones[p], carLengthM, carWidthM, out Vector3 ma)) continue;
            if (!SampleGroundPatch(images[cb], (Cam)cb, zones[p], carLengthM, carWidthM, out Vector3 mb)) continue;
            meansA[p] = ma;
            meansB[p] = mb;
            valid[p] = true;
            anyPair = true;
        }

        if (!anyPair) return false;
        var solved = new Vector3[4];
        SolveFromOverlapMeans(meansA, meansB, valid, solved);
        float t = Mathf.Clamp(lerpFactor, 0.01f, 1.0f);
        for (int i = 0; i < 4; i++)
            smoothedGains[i] = smoothedGains[i].Lerp(solved[i], t);
        return true;
    }

    private static bool SampleGroundPatch(Image img, Cam cam, Vector2 groundXz, float carLengthM, float carWidthM, out Vector3 rgb)
    {
        CameraCalProfile cal = CameraCalibration.GetCamera(cam);
        if (!HomographyCalibrator.TryProjectGroundToUv(groundXz, cam, cal, carLengthM, carWidthM, out Vector2 uv))
        {
            rgb = Vector3.One * 0.5f;
            return false;
        }
        int w = img.GetWidth();
        int h = img.GetHeight();
        if (w < 4 || h < 4)
        {
            rgb = Vector3.One * 0.5f;
            return false;
        }
        int cx = Mathf.Clamp(Mathf.RoundToInt(uv.X * (w - 1)), 1, w - 2);
        int cy = Mathf.Clamp(Mathf.RoundToInt(uv.Y * (h - 1)), 1, h - 2);
        Vector3 acc = Vector3.Zero;
        for (int dy = -1; dy <= 1; dy++)
        {
            for (int dx = -1; dx <= 1; dx++)
            {
                Color c = img.GetPixel(cx + dx, cy + dy);
                acc += new Vector3(c.R, c.G, c.B);
            }
        }
        rgb = acc / 9.0f;
        return true;
    }

    private static float Channel(Vector3 v, int ch) => ch == 0 ? v.X : (ch == 1 ? v.Y : v.Z);

    private static Vector3 SetChannel(Vector3 v, int ch, float val) =>
        ch == 0 ? new Vector3(val, v.Y, v.Z) : (ch == 1 ? new Vector3(v.X, val, v.Z) : new Vector3(v.X, v.Y, val));
}
