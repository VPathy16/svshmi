using System;
using Godot;

/// <summary>
/// True temporal ClearSight Transparent Chassis underbody ground-history memory (100% GLES 3.0 compatible).
/// Maintains a zero-GC 128x256 RGBA8 double-buffered ground texture under the vehicle footprint,
/// advecting and rotating historical road pixels by wheel-speed &amp; steering yaw odometry while
/// sampling newly uncovered leading-edge asphalt from the live Front or Rear camera.
/// </summary>
public sealed class ClearSightMemory
{
    public const int Width = 128;
    public const int Height = 256;

    public ImageTexture Texture { get; private set; }
    public bool IsSeeded { get; private set; }
    public int AdvectedSteps { get; private set; }

    private byte[] _bufA = new byte[Width * Height * 4];
    private byte[] _bufB = new byte[Width * Height * 4];

    public void EnsureInitialized()
    {
        if (Texture != null) return;
        FillNeutralAsphalt(_bufA);
        Image img = Image.CreateFromData(Width, Height, false, Image.Format.Rgba8, _bufA);
        Texture = ImageTexture.CreateFromImage(img);
    }

    public void SeedFromCameras(
        Texture2D frontFeed,
        Texture2D rearFeed,
        float carLengthM,
        float carWidthM,
        Vector3 frontGain,
        Vector3 rearGain)
    {
        EnsureInitialized();
        Image frontImg = SafeGetImage(frontFeed);
        Image rearImg = SafeGetImage(rearFeed);
        Vector2 halfExt = new(carWidthM * 0.5f * 1.12f, carLengthM * 0.5f * 1.07f);
        float frontProbeZ = -(carLengthM * 0.5f + 0.55f);
        float rearProbeZ = carLengthM * 0.5f + 0.55f;

        for (int iy = 0; iy < Height; iy++)
        {
            float v = (iy + 0.5f) / Height;
            float z = (v - 0.5f) * 2.0f * halfExt.Y;
            bool useFront = z <= 0.0f || rearImg == null;
            Image src = useFront ? frontImg : rearImg;
            Cam cam = useFront ? Cam.Front : Cam.Rear;
            Vector3 gain = useFront ? frontGain : rearGain;
            float sampleZ = useFront
                ? frontProbeZ - Mathf.Abs(z) * 0.35f
                : rearProbeZ + Mathf.Abs(z) * 0.35f;

            for (int ix = 0; ix < Width; ix++)
            {
                float u = (ix + 0.5f) / Width;
                float x = (u - 0.5f) * 2.0f * halfExt.X;
                int dst = (iy * Width + ix) * 4;
                if (src != null && TrySampleCameraGround(src, cam, new Vector2(x * 0.92f, sampleZ), carLengthM, carWidthM, gain, out Color col))
                {
                    WriteRgba(_bufA, dst, col);
                }
                else
                {
                    byte baseVal = (byte)Mathf.Clamp(34 + ((ix * 7 + iy * 13) % 11), 24, 54);
                    _bufA[dst + 0] = baseVal;
                    _bufA[dst + 1] = (byte)(baseVal + 2);
                    _bufA[dst + 2] = (byte)(baseVal + 6);
                    _bufA[dst + 3] = 255;
                }
            }
        }

        IsSeeded = true;
        Upload();
    }

    public void StepOdometry(
        float deltaForwardM,
        float deltaYawRad,
        Texture2D leadFeed,
        bool reversing,
        float carLengthM,
        float carWidthM,
        Vector3 leadGain)
    {
        EnsureInitialized();
        if (!IsSeeded)
            SeedFromCameras(reversing ? null : leadFeed, reversing ? leadFeed : null, carLengthM, carWidthM, leadGain, leadGain);
        if (Mathf.Abs(deltaForwardM) < 1e-4f && Mathf.Abs(deltaYawRad) < 1e-4f)
            return;

        Image leadImg = SafeGetImage(leadFeed);
        Cam leadCam = reversing ? Cam.Rear : Cam.Front;
        Vector2 halfExt = new(carWidthM * 0.5f * 1.12f, carLengthM * 0.5f * 1.07f);
        float c = Mathf.Cos(deltaYawRad);
        float s = Mathf.Sin(deltaYawRad);
        float leadEdgeZ = reversing ? (carLengthM * 0.5f + 0.50f) : -(carLengthM * 0.5f + 0.50f);

        for (int iy = 0; iy < Height; iy++)
        {
            float v = (iy + 0.5f) / Height;
            float z = (v - 0.5f) * 2.0f * halfExt.Y;
            for (int ix = 0; ix < Width; ix++)
            {
                float u = (ix + 0.5f) / Width;
                float x = (u - 0.5f) * 2.0f * halfExt.X;

                // Previous car-local coordinate of the ground patch currently at (x, z)
                float prevX = x * c + z * s;
                float prevZ = -x * s + z * c - deltaForwardM;
                float pu = prevX / (2.0f * halfExt.X) + 0.5f;
                float pv = prevZ / (2.0f * halfExt.Y) + 0.5f;
                int dst = (iy * Width + ix) * 4;

                if (pu >= 0.0f && pu <= 1.0f && pv >= 0.0f && pv <= 1.0f)
                {
                    BilinearCopy(_bufA, pu, pv, _bufB, dst);
                }
                else
                {
                    float probeZ = reversing ? Mathf.Max(prevZ, leadEdgeZ) : Mathf.Min(prevZ, leadEdgeZ);
                    if (leadImg != null && TrySampleCameraGround(leadImg, leadCam, new Vector2(prevX * 0.94f, probeZ), carLengthM, carWidthM, leadGain, out Color col))
                    {
                        WriteRgba(_bufB, dst, col);
                    }
                    else
                    {
                        float cu = Mathf.Clamp(pu, 0.0f, 1.0f);
                        float cv = Mathf.Clamp(pv, 0.0f, 1.0f);
                        BilinearCopy(_bufA, cu, cv, _bufB, dst);
                    }
                }
            }
        }

        (_bufA, _bufB) = (_bufB, _bufA);
        AdvectedSteps++;
        Upload();
    }

    public Color PeekNormalized(float u, float v)
    {
        int ix = Mathf.Clamp(Mathf.RoundToInt(u * (Width - 1)), 0, Width - 1);
        int iy = Mathf.Clamp(Mathf.RoundToInt(v * (Height - 1)), 0, Height - 1);
        int idx = (iy * Width + ix) * 4;
        return new Color(_bufA[idx] / 255.0f, _bufA[idx + 1] / 255.0f, _bufA[idx + 2] / 255.0f, 1.0f);
    }

    private void Upload()
    {
        Image updated = Image.CreateFromData(Width, Height, false, Image.Format.Rgba8, _bufA);
        Texture.Update(updated);
    }

    private static Image SafeGetImage(Texture2D tex)
    {
        if (tex == null) return null;
        Image img = tex.GetImage();
        return (img != null && !img.IsEmpty()) ? img : null;
    }

    private static bool TrySampleCameraGround(
        Image img,
        Cam cam,
        Vector2 groundXz,
        float carLengthM,
        float carWidthM,
        Vector3 gain,
        out Color color)
    {
        CameraCalProfile cal = CameraCalibration.GetCamera(cam);
        if (!HomographyCalibrator.TryProjectGroundToUv(groundXz, cam, cal, carLengthM, carWidthM, out Vector2 uv))
        {
            color = Colors.Black;
            return false;
        }
        int w = img.GetWidth();
        int h = img.GetHeight();
        int px = Mathf.Clamp(Mathf.RoundToInt(uv.X * (w - 1)), 0, w - 1);
        int py = Mathf.Clamp(Mathf.RoundToInt(uv.Y * (h - 1)), 0, h - 1);
        Color raw = img.GetPixel(px, py);
        color = new Color(
            Mathf.Clamp(raw.R * gain.X, 0.0f, 1.0f),
            Mathf.Clamp(raw.G * gain.Y, 0.0f, 1.0f),
            Mathf.Clamp(raw.B * gain.Z, 0.0f, 1.0f),
            1.0f);
        return true;
    }

    private static void BilinearCopy(byte[] src, float u, float v, byte[] dst, int dstOffset)
    {
        float fx = Mathf.Clamp(u * (Width - 1), 0.0f, Width - 1.001f);
        float fy = Mathf.Clamp(v * (Height - 1), 0.0f, Height - 1.001f);
        int x0 = (int)fx;
        int y0 = (int)fy;
        int x1 = Math.Min(x0 + 1, Width - 1);
        int y1 = Math.Min(y0 + 1, Height - 1);
        float tx = fx - x0;
        float ty = fy - y0;

        int i00 = (y0 * Width + x0) * 4;
        int i10 = (y0 * Width + x1) * 4;
        int i01 = (y1 * Width + x0) * 4;
        int i11 = (y1 * Width + x1) * 4;

        for (int c = 0; c < 3; c++)
        {
            float top = Mathf.Lerp(src[i00 + c], src[i10 + c], tx);
            float bot = Mathf.Lerp(src[i01 + c], src[i11 + c], tx);
            dst[dstOffset + c] = (byte)Mathf.Clamp(Mathf.RoundToInt(Mathf.Lerp(top, bot, ty)), 0, 255);
        }
        dst[dstOffset + 3] = 255;
    }

    private static void WriteRgba(byte[] buf, int idx, Color c)
    {
        buf[idx + 0] = (byte)Mathf.Clamp(Mathf.RoundToInt(c.R * 255.0f), 0, 255);
        buf[idx + 1] = (byte)Mathf.Clamp(Mathf.RoundToInt(c.G * 255.0f), 0, 255);
        buf[idx + 2] = (byte)Mathf.Clamp(Mathf.RoundToInt(c.B * 255.0f), 0, 255);
        buf[idx + 3] = 255;
    }

    private static void FillNeutralAsphalt(byte[] buf)
    {
        for (int i = 0; i < buf.Length; i += 4)
        {
            buf[i + 0] = 32;
            buf[i + 1] = 35;
            buf[i + 2] = 42;
            buf[i + 3] = 255;
        }
    }
}
