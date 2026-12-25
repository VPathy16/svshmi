using System;
using Godot;

/// <summary>Candidate Automated Parking Assist (APA) slot in car-space metres (X right, Y rearwards +Z).</summary>
public readonly struct ApaBaySlot
{
    public int Id { get; }
    public string Code { get; }
    public Vector2 CenterM { get; }
    public Vector2 SizeM { get; }
    public bool Occupied { get; }

    public ApaBaySlot(int id, string code, Vector2 centerM, Vector2 sizeM, bool occupied = false)
    {
        Id = id;
        Code = code;
        CenterM = centerM;
        SizeM = sizeM;
        Occupied = occupied;
    }
}

/// <summary>Moving Object Detection (MOD) active target bounding box &amp; ground range.</summary>
public readonly struct ModDetection
{
    public bool Active { get; init; }
    public Cam Camera { get; init; }
    public Rect2 UvRect { get; init; }
    public float DistanceM { get; init; }
    public string Label { get; init; }
}

/// <summary>
/// Shared Auto-Park (APA) touch bay selection, cubic Hermite S-curve docking planner,
/// and Moving Object Detection (MOD) state shared across 2D, 3D, and 360° Top View.
/// </summary>
public static class ParkAssistState
{
    public static event Action Changed;

    private static readonly ApaBaySlot[] Bays =
    {
        new(0, "P1", new Vector2(-2.02f, 1.15f), new Vector2(1.74f, 4.05f), false),
        new(1, "P2", new Vector2( 2.02f, 1.15f), new Vector2(1.74f, 4.05f), false),
    };

    public static int SelectedBayIndex { get; private set; } = 1;
    public static ModDetection CurrentMod { get; private set; }

    public static ApaBaySlot[] GetBays() => Bays;

    public static ApaBaySlot GetSelectedBay() => Bays[Mathf.Clamp(SelectedBayIndex, 0, Bays.Length - 1)];

    public static void SelectBay(int index)
    {
        int clamped = Mathf.Clamp(index, 0, Bays.Length - 1);
        if (SelectedBayIndex == clamped) return;
        SelectedBayIndex = clamped;
        Changed?.Invoke();
    }

    public static int HitTestBay(Vector2 carSpaceMeters)
    {
        for (int i = 0; i < Bays.Length; i++)
        {
            ApaBaySlot bay = Bays[i];
            if (bay.Occupied) continue;
            Vector2 half = bay.SizeM * 0.56f;
            if (Mathf.Abs(carSpaceMeters.X - bay.CenterM.X) <= half.X &&
                Mathf.Abs(carSpaceMeters.Y - bay.CenterM.Y) <= half.Y)
            {
                return i;
            }
        }
        return -1;
    }

    /// <summary>Samples a C1-continuous cubic Hermite S-curve docking path from rear bumper center into the selected bay.</summary>
    public static void SampleDockingCurve(float startZ, Vector2 targetCenterM, Vector2[] outPoints)
    {
        if (outPoints == null || outPoints.Length < 2) return;
        var p0 = new Vector2(0.0f, startZ);
        var p1 = new Vector2(targetCenterM.X, targetCenterM.Y + 0.35f);
        float spanZ = Mathf.Max(1.2f, Mathf.Abs(p1.Y - p0.Y) + 1.15f);
        var m0 = new Vector2(0.0f, spanZ * 0.85f);
        var m1 = new Vector2(0.0f, spanZ * 0.85f);

        int last = outPoints.Length - 1;
        for (int i = 0; i <= last; i++)
        {
            float t = (float)i / last;
            float t2 = t * t;
            float t3 = t2 * t;
            float h00 = 2.0f * t3 - 3.0f * t2 + 1.0f;
            float h10 = t3 - 2.0f * t2 + t;
            float h01 = -2.0f * t3 + 3.0f * t2;
            float h11 = t3 - t2;
            outPoints[i] = h00 * p0 + h10 * m0 + h01 * p1 + h11 * m1;
        }
    }

    public static void SetModDetection(bool active, Cam cam, Rect2 uvRect, float distanceM, string label = "MOD · OBJECT")
    {
        var clampedRect = new Rect2(
            Mathf.Clamp(uvRect.Position.X, 0.02f, 0.90f),
            Mathf.Clamp(uvRect.Position.Y, 0.04f, 0.90f),
            Mathf.Clamp(uvRect.Size.X, 0.06f, 0.65f),
            Mathf.Clamp(uvRect.Size.Y, 0.06f, 0.65f));
        float clampedDist = Mathf.Clamp(distanceM, 0.2f, 15.0f);
        bool changed = CurrentMod.Active != active
            || CurrentMod.Camera != cam
            || !Mathf.IsEqualApprox(CurrentMod.DistanceM, clampedDist)
            || !CurrentMod.UvRect.IsEqualApprox(clampedRect);
        CurrentMod = new ModDetection
        {
            Active = active,
            Camera = cam,
            UvRect = clampedRect,
            DistanceM = clampedDist,
            Label = string.IsNullOrWhiteSpace(label) ? "MOD · OBJECT" : label,
        };
        if (changed) Changed?.Invoke();
    }

    public static void ClearModDetection()
    {
        if (!CurrentMod.Active) return;
        CurrentMod = default;
        Changed?.Invoke();
    }

    public static void Reset()
    {
        SelectedBayIndex = 1;
        CurrentMod = default;
        Changed?.Invoke();
    }
}
