using System.Collections.Generic;
using Godot;

/// <summary>
/// Builds a smooth fallback car body by lofting cross-sections along the vehicle length.
/// One surface coloured per vertex: paint, glass and lamps.
/// </summary>
public static class CarMeshBuilder
{
    private static readonly Color Glass = new(0.07f, 0.085f, 0.1f);
    private static readonly Color Headlamp = new(0.96f, 0.97f, 1.0f);
    private static readonly Color Taillamp = new(0.72f, 0.07f, 0.07f);
    private const int Stations = 36;

    /// <summary>Length, width and height in metres. Y is up, -Z is the front of the car.</summary>
    public static ArrayMesh Build(float length, float width, Color paint, float height = 1.44f)
    {
        var rings = new List<Vector3[]>(Stations + 1);
        for (int station = 0; station <= Stations; station++)
            rings.Add(Ring((float)station / Stations, length, width, height));

        var surface = new SurfaceTool();
        surface.Begin(Mesh.PrimitiveType.Triangles);
        surface.SetSmoothGroup(0u);
        int count = rings[0].Length;
        for (int station = 0; station < Stations; station++)
        {
            float t = (station + 0.5f) / Stations;
            for (int point = 0; point < count - 1; point++)
            {
                surface.SetColor(Colour(t, point, count, paint));
                Vector3 a = rings[station][point];
                Vector3 b = rings[station][point + 1];
                Vector3 c = rings[station + 1][point + 1];
                Vector3 d = rings[station + 1][point];
                surface.AddVertex(a);
                surface.AddVertex(b);
                surface.AddVertex(c);
                surface.AddVertex(a);
                surface.AddVertex(c);
                surface.AddVertex(d);
            }
        }
        foreach (int end in new[] { 0, Stations })
        {
            Vector3[] ring = rings[end];
            Vector3 centre = Vector3.Zero;
            foreach (Vector3 corner in ring) centre += corner;
            centre /= ring.Length;
            surface.SetColor(paint);
            for (int point = 0; point < count - 1; point++)
            {
                Vector3 first = ring[point];
                Vector3 second = ring[point + 1];
                surface.AddVertex(centre);
                if (end == 0)
                {
                    surface.AddVertex(second);
                    surface.AddVertex(first);
                }
                else
                {
                    surface.AddVertex(first);
                    surface.AddVertex(second);
                }
            }
        }
        surface.GenerateNormals();
        return surface.Commit();
    }

    private static Vector3[] Ring(float t, float length, float width, float height)
    {
        float z = (t - 0.5f) * length;
        float fromEnd = Mathf.Min(t, 1.0f - t);
        float ease = Mathf.Sqrt(1.0f - Mathf.Pow(1.0f - Mathf.Min(fromEnd / 0.07f, 1.0f), 2.0f));
        float half = width * 0.5f * (1.0f - 0.12f * Mathf.Pow(Mathf.Abs(2.0f * t - 1.0f), 3.0f)) * Mathf.Lerp(0.62f, 1.0f, ease);
        float sill = 0.2f + 0.1f * Mathf.Pow(Mathf.Abs(2.0f * t - 1.0f), 6.0f);
        float belt = t < 0.5f
            ? Mathf.Lerp(0.7f, 0.93f, Mathf.SmoothStep(0.0f, 0.3f, t))
            : Mathf.Lerp(0.96f, 0.86f, Mathf.SmoothStep(0.86f, 1.0f, t));
        float middle = (sill + belt) * 0.5f;
        sill = Mathf.Lerp(middle - 0.12f, sill, ease);
        belt = Mathf.Lerp(middle + 0.14f, belt, ease);
        float cabin = Mathf.SmoothStep(0.25f, 0.41f, t) * (1.0f - Mathf.SmoothStep(0.66f, 0.9f, t));
        float roof = Mathf.Lerp(belt + 0.03f, height, cabin);
        float roofHalf = Mathf.Lerp(half * 0.78f, half * 0.7f, cabin);
        Vector2[] left =
        {
            new(-half * 0.84f, sill),
            new(-half, sill + 0.16f),
            new(-half, Mathf.Lerp(sill + 0.16f, belt, 0.7f)),
            new(-half * 0.96f, belt),
            new(-roofHalf, roof),
            new(-roofHalf * 0.5f, roof + 0.035f * cabin + 0.012f),
        };
        var ring = new Vector3[left.Length * 2 + 1];
        for (int i = 0; i < left.Length; i++)
            ring[i] = new Vector3(left[i].X, left[i].Y, z);
        ring[left.Length] = new Vector3(0.0f, roof + 0.045f * cabin + 0.018f, z);
        for (int i = 0; i < left.Length; i++)
        {
            Vector2 p = left[left.Length - 1 - i];
            ring[left.Length + 1 + i] = new Vector3(-p.X, p.Y, z);
        }
        return ring;
    }

    private static Color Colour(float t, int point, int count, Color paint)
    {
        int mirrored = Mathf.Min(point, count - 2 - point);
        if (mirrored == 3 && t > 0.3f && t < 0.86f) return Glass;
        if (mirrored >= 4 && ((t > 0.27f && t < 0.41f) || (t > 0.68f && t < 0.88f))) return Glass;
        if (mirrored == 2 && t < 0.05f) return Headlamp;
        if (mirrored == 2 && t > 0.95f) return Taillamp;
        return paint;
    }
}
