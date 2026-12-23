#pragma once

#include <array>
#include <godot_cpp/classes/external_texture.hpp>
#include <godot_cpp/classes/image.hpp>
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/node.hpp>
#include "svs_camera_buffer_api.h"

namespace godot {

/**
 * HardwareBufferCameraServer — Godot 4 GDExtension Node.
 *
 * Drains svs::CameraBufferHub on Godot's render thread each frame and binds
 * zero-copy ExternalTextures (Android AHardwareBuffer / Linux DMA-BUF EGLImage)
 * or reusable ImageTextures (CPU fallback) directly to SignalHub.Camera.
 */
class HardwareBufferCameraServer : public Node {
    GDCLASS(HardwareBufferCameraServer, Node)

public:
    HardwareBufferCameraServer() = default;
    ~HardwareBufferCameraServer() override;

    void configure(int width, int height);
    bool attach_to_hub();
    uint64_t get_frames_presented(int cam_index) const;
    uint64_t get_frames_dropped(int cam_index) const;

    void _process(double delta) override;

protected:
    static void _bind_methods();

private:
    static constexpr int kCamCount = 4;
    int _width = 1280;
    int _height = 800;
    bool _attached = false;

    std::array<Ref<ExternalTexture>, kCamCount> _ext_textures;
    std::array<Ref<ImageTexture>, kCamCount> _cpu_textures;
    std::array<svs::FrameDescriptor, kCamCount> _active_frames;

    void _present_frame(int cam_idx, svs::FrameDescriptor& next_frame);
};

} // namespace godot
