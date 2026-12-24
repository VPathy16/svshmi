using Godot;

/// <summary>
/// Where the four cameras sit on the car and how each one looks out (6-DoF extrinsics + lens intrinsics).
/// Reads per-camera extrinsics and intrinsics from CameraCalibration.
/// </summary>
public static class CameraRig
{
    public const float DefaultFovDeg = 138.0f;

    /// <summary>Pose of one camera. The camera looks along -Z of the returned transform.</summary>
    public static Transform3D Mount(Cam cam, float carLengthM, float carWidthM)
    {
        float halfLength = carLengthM * 0.5f;
        float halfWidth = carWidthM * 0.5f;
        CameraCalProfile cal = CameraCalibration.GetCamera(cam);
        float h = cal.HeightM;
        float pitch = cal.PitchDeg;
        float outset = cal.OutsetM;
        float ahead = cal.AheadM;
        float yawOff = cal.YawOffsetDeg;
        float roll = cal.RollDeg;
        return cam switch
        {
            Cam.Front => Pose(new Vector3(0.0f, h, -halfLength - outset), 0.0f + yawOff, pitch, roll),
            Cam.Rear => Pose(new Vector3(0.0f, h, halfLength + outset), 180.0f + yawOff, pitch, roll),
            Cam.Left => Pose(new Vector3(-halfWidth - outset, h, -ahead), 90.0f + yawOff, pitch, roll),
            _ => Pose(new Vector3(halfWidth + outset, h, -ahead), -90.0f + yawOff, pitch, roll),
        };
    }

    public static float FovDeg(Cam cam) => CameraCalibration.GetCamera(cam).FovDeg;

    public static float Distortion(Cam cam) => CameraCalibration.GetCamera(cam).K1;

    public static float K2(Cam cam) => CameraCalibration.GetCamera(cam).K2;

    private static Transform3D Pose(Vector3 origin, float yawDeg, float pitchDeg, float rollDeg) =>
        new(Basis.FromEuler(new Vector3(Mathf.DegToRad(-pitchDeg), Mathf.DegToRad(yawDeg), Mathf.DegToRad(rollDeg))), origin);
}
