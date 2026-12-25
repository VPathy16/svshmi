using System;
using Godot;

/// <summary>Result of a 4-point ground target 6-DoF + Kannala-Brandt calibration solve.</summary>
public readonly struct CalSolveResult
{
    public CameraCalProfile Profile { get; init; }
    public float RmseNorm { get; init; }
    public float RmsePx { get; init; }
    public bool Converged { get; init; }
}

/// <summary>
/// On-target EOL factory &amp; dealership 4-point ground target homography / 6-DoF solver.
/// Solves (PitchDeg, FovDeg, RollDeg, YawOffsetDeg, K1) against four floor-mat target corners.
/// </summary>
public static class HomographyCalibrator
{
    /// <summary>Canonical 4-corner calibration mat coordinates (X, Z) in car-space metres (Y = 0) ordered clockwise [NL, NR, FR, FL] on screen.</summary>
    public static Vector2[] DefaultTargetQuadMeters(Cam cam, float carLengthM, float carWidthM)
    {
        float halfL = carLengthM * 0.5f;
        float halfW = carWidthM * 0.5f;
        return cam switch
        {
            Cam.Front => new Vector2[]
            {
                new(-0.90f, -(halfL + 0.90f)),
                new( 0.90f, -(halfL + 0.90f)),
                new( 0.90f, -(halfL + 2.95f)),
                new(-0.90f, -(halfL + 2.95f)),
            },
            Cam.Rear => new Vector2[]
            {
                new( 0.90f, halfL + 0.90f),
                new(-0.90f, halfL + 0.90f),
                new(-0.90f, halfL + 2.95f),
                new( 0.90f, halfL + 2.95f),
            },
            Cam.Left => new Vector2[]
            {
                new(-(halfW + 0.85f),  0.95f),
                new(-(halfW + 0.85f), -0.95f),
                new(-(halfW + 2.75f), -0.95f),
                new(-(halfW + 2.75f),  0.95f),
            },
            _ => new Vector2[]
            {
                new(halfW + 0.85f, -0.95f),
                new(halfW + 0.85f,  0.95f),
                new(halfW + 2.75f,  0.95f),
                new(halfW + 2.75f, -0.95f),
            },
        };
    }

    public static Transform3D BuildPose(Cam cam, CameraCalProfile cal, float carLengthM, float carWidthM)
    {
        float halfL = carLengthM * 0.5f;
        float halfW = carWidthM * 0.5f;
        Vector3 origin = cam switch
        {
            Cam.Front => new Vector3(0.0f, cal.HeightM, -halfL - cal.OutsetM),
            Cam.Rear => new Vector3(0.0f, cal.HeightM, halfL + cal.OutsetM),
            Cam.Left => new Vector3(-halfW - cal.OutsetM, cal.HeightM, -cal.AheadM),
            _ => new Vector3(halfW + cal.OutsetM, cal.HeightM, -cal.AheadM),
        };
        float baseYaw = cam switch
        {
            Cam.Front => 0.0f,
            Cam.Rear => 180.0f,
            Cam.Left => 90.0f,
            _ => -90.0f,
        };
        Basis basis = Basis.FromEuler(new Vector3(
            Mathf.DegToRad(-cal.PitchDeg),
            Mathf.DegToRad(baseYaw + cal.YawOffsetDeg),
            Mathf.DegToRad(cal.RollDeg)));
        return new Transform3D(basis, origin);
    }

    public static bool TryProjectGroundToUv(
        Vector2 groundXz,
        Cam cam,
        CameraCalProfile cal,
        float carLengthM,
        float carWidthM,
        out Vector2 uv)
    {
        Transform3D mount = BuildPose(cam, cal, carLengthM, carWidthM);
        Vector3 ray = new Vector3(groundXz.X, 0.0f, groundXz.Y) - mount.Origin;
        Vector3 forward = -mount.Basis.Z;
        float depth = ray.Dot(forward);
        if (depth <= 0.05f)
        {
            uv = new Vector2(0.5f, 0.5f);
            return false;
        }
        float tanX = Mathf.Tan(Mathf.DegToRad(Mathf.Clamp(cal.FovDeg, 50.0f, 185.0f) * 0.5f));
        float tanY = tanX / CameraCalibration.Aspect;
        float px = ray.Dot(mount.Basis.X) / (depth * tanX);
        float py = ray.Dot(mount.Basis.Y) / (depth * tanY);
        float r2 = Mathf.Min(px * px + py * py, 2.6f);
        float radial = 1.0f + cal.K1 * r2 + cal.K2 * r2 * r2;
        uv = new Vector2(
            px * radial * 0.5f + 0.5f + cal.PrincipalX * 0.5f,
            -py * radial * 0.5f + 0.5f + cal.PrincipalY * 0.5f);
        return true;
    }

    public static Vector2[] ProjectQuadToUv(Cam cam, CameraCalProfile cal, float carLengthM, float carWidthM)
    {
        Vector2[] world = DefaultTargetQuadMeters(cam, carLengthM, carWidthM);
        var uvs = new Vector2[4];
        for (int i = 0; i < 4; i++)
        {
            if (!TryProjectGroundToUv(world[i], cam, cal, carLengthM, carWidthM, out Vector2 uv))
                uv = new Vector2(0.5f, 0.5f);
            uvs[i] = new Vector2(Mathf.Clamp(uv.X, 0.04f, 0.96f), Mathf.Clamp(uv.Y, 0.06f, 0.96f));
        }
        return uvs;
    }

    public static CalSolveResult SolveFromQuad(
        Cam cam,
        CameraCalProfile seed,
        Vector2[] observedUvs,
        float carLengthM,
        float carWidthM,
        int referenceWidthPx = 1280)
    {
        if (seed == null || observedUvs == null || observedUvs.Length < 4)
            throw new ArgumentException("Requires seed profile and 4 observed UV target corners.");

        Vector2[] world = DefaultTargetQuadMeters(cam, carLengthM, carWidthM);
        CameraCalProfile best = seed.Clone();

        float EvalCost(CameraCalProfile candidate)
        {
            float sumSq = 0.0f;
            for (int i = 0; i < 4; i++)
            {
                if (!TryProjectGroundToUv(world[i], cam, candidate, carLengthM, carWidthM, out Vector2 pred))
                    return 1e6f;
                Vector2 diff = pred - observedUvs[i];
                sumSq += diff.LengthSquared();
            }
            return sumSq * 0.25f;
        }

        float bestCost = EvalCost(best);
        float[] baseSteps = { 4.0f, 6.0f, 2.0f, 2.5f, 0.04f };
        for (int scaleIdx = 0; scaleIdx < 8; scaleIdx++)
        {
            float scale = Mathf.Pow(0.48f, scaleIdx);
            for (int sweep = 0; sweep < 5; sweep++)
            {
                for (int param = 0; param < 5; param++)
                {
                    float delta = baseSteps[param] * scale;
                    bool improved = false;
                    foreach (float dir in new[] { -1.0f, 1.0f })
                    {
                        CameraCalProfile cand = best.Clone();
                        switch (param)
                        {
                            case 0: cand.PitchDeg = Mathf.Clamp(cand.PitchDeg + dir * delta, 2.0f, 65.0f); break;
                            case 1: cand.FovDeg = Mathf.Clamp(cand.FovDeg + dir * delta, 60.0f, 185.0f); break;
                            case 2: cand.RollDeg = Mathf.Clamp(cand.RollDeg + dir * delta, -15.0f, 15.0f); break;
                            case 3: cand.YawOffsetDeg = Mathf.Clamp(cand.YawOffsetDeg + dir * delta, -18.0f, 18.0f); break;
                            case 4: cand.K1 = Mathf.Clamp(cand.K1 + dir * delta, -0.48f, 0.35f); break;
                        }
                        float cost = EvalCost(cand);
                        if (cost + 1e-9f < bestCost)
                        {
                            bestCost = cost;
                            best = cand;
                            improved = true;
                            break;
                        }
                    }
                    if (improved) continue;
                }
            }
        }

        float rmseNorm = Mathf.Sqrt(Mathf.Max(0.0f, bestCost));
        float rmsePx = rmseNorm * referenceWidthPx;
        return new CalSolveResult
        {
            Profile = best,
            RmseNorm = rmseNorm,
            RmsePx = rmsePx,
            Converged = rmsePx < 6.0f,
        };
    }
}
