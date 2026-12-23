using System.Collections.Generic;
using Godot;

/// <summary>
/// Zero-copy camera frames on Android Automotive (EVS / HardwareBuffer).
/// Binds one ExternalTexture per camera to SignalHub.Instance.Camera.
/// Off Android, Attach() returns false so MockPlayer keeps supplying frames.
/// </summary>
[GlobalClass]
public partial class AndroidCameraSource : Node
{
    [Export] public Vector2 FrameSize { get; set; } = new(1280.0f, 800.0f);

    private readonly List<Texture2D> _textures = new();

    /// <summary>Creates the textures and puts them on the hub. Call once, after the plugin is up.</summary>
    public bool Attach()
    {
        if (!ClassDB.ClassExists("ExternalTexture") || !ClassDB.CanInstantiate("ExternalTexture"))
            return false;
        if (OS.GetName() != "Android")
            return false;
        for (int cam = 0; cam < CameraSignals.CamCount; cam++)
        {
            if (ClassDB.Instantiate("ExternalTexture").AsGodotObject() is not Texture2D texture)
                return false;
            texture.Set("size", FrameSize);
            _textures.Add(texture);
            SignalHub.Instance.Camera.SetFeed((Cam)cam, texture);
        }
        if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = false;
        return true;
    }

    /// <summary>Shows the HardwareBuffer with this id on the camera's texture.</summary>
    public void PushBuffer(Cam cam, long externalBufferId)
    {
        int index = (int)cam;
        if (index < 0 || index >= _textures.Count) return;
        _textures[index].Call("set_external_buffer_id", externalBufferId);
        CameraPipeline.Instance?.NotifyFrame(index);
    }

    /// <summary>OpenGL texture id for plugins that render through a SurfaceTexture instead.</summary>
    public long GetTextureId(Cam cam)
    {
        int index = (int)cam;
        if (index < 0 || index >= _textures.Count) return 0;
        return _textures[index].Call("get_external_texture_id").AsInt64();
    }
}
