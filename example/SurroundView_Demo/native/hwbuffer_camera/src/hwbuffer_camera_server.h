#pragma once

#include <array>
#include <vector>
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
 * zero-copy ExternalTextures (Android AHardwareBuffer / Linux DMA-BUF EGLImageKHR)
 * or reusable ImageTextures (CPU RGBA8/RGB8/NV12/YUYV fallback) directly to SignalHub.Camera.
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
    std::array<void*, kCamCount> _egl_images{nullptr, nullptr, nullptr, nullptr};
    std::array<std::vector<uint8_t>, kCamCount> _rgba_scratch;

    void _present_frame(int cam_idx, svs::FrameDescriptor& next_frame);
    bool _bind_dmabuf_egl_image(int cam_idx, const svs::FrameDescriptor& frame, uint32_t gl_tex_id);
    void _destroy_egl_image(int cam_idx);
};

} // namespace godot
