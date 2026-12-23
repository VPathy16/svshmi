using Godot;

/// <summary>
/// Builds the surround view bowl: a flat floor that curves smoothly up into a wall.
/// The mesh carries positions only; bowl_projection.gdshader projects the four feeds.
/// </summary>
public static class BowlMeshBuilder
{
    /// <summary>Radii and height in metres. Y is up, -Z is the front of the car.</summary>
    public static ArrayMesh Build(float floorRadius, float rimRadius, float height, int rings = 48, int segments = 128)
    {
        var surface = new SurfaceTool();
        surface.Begin(Mesh.PrimitiveType.Triangles);
        for (int ring = 0; ring <= rings; ring++)
        {
            for (int segment = 0; segment <= segments; segment++)
                surface.AddVertex(Point(Mathf.Tau * segment / segments, (float)ring / rings, floorRadius, rimRadius, height));
        }
        int row = segments + 1;
        for (int ring = 0; ring < rings; ring++)
        {
            for (int segment = 0; segment < segments; segment++)
            {
                int corner = ring * row + segment;
                surface.AddIndex(corner);
                surface.AddIndex(corner + row);
                surface.AddIndex(corner + 1);
                surface.AddIndex(corner + 1);
                surface.AddIndex(corner + row);
                surface.AddIndex(corner + row + 1);
            }
        }
        return surface.Commit();
    }

    /// <summary>Half of the rings cover the flat floor, the rest climb the wall with a smooth C2 rise.</summary>
    private static Vector3 Point(float angle, float outward, float floorRadius, float rimRadius, float height)
    {
        float radius = floorRadius * Mathf.Min(outward * 2.0f, 1.0f);
        float lift = 0.0f;
        if (outward > 0.5f)
        {
            float climb = (outward - 0.5f) * 2.0f;
            radius = Mathf.Lerp(floorRadius, rimRadius, climb);
            lift = height * Mathf.Pow(climb, 2.2f);
        }
        return new Vector3(Mathf.Cos(angle) * radius, lift, Mathf.Sin(angle) * radius);
    }
}
