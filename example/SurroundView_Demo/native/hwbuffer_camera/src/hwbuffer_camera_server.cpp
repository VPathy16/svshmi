#include "hwbuffer_camera_server.h"

#include <godot_cpp/classes/os.hpp>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/variant/packed_byte_array.hpp>

namespace godot {

HardwareBufferCameraServer::~HardwareBufferCameraServer() {
    auto& hub = svs::CameraBufferHub::instance();
    for (int i = 0; i < kCamCount; ++i) {
        hub.release_frame(_active_frames[i]);
    }
}

void HardwareBufferCameraServer::_bind_methods() {
    ClassDB::bind_method(D_METHOD("configure", "width", "height"), &HardwareBufferCameraServer::configure);
    ClassDB::bind_method(D_METHOD("attach_to_hub"), &HardwareBufferCameraServer::attach_to_hub);
    ClassDB::bind_method(D_METHOD("get_frames_presented", "cam_index"), &HardwareBufferCameraServer::get_frames_presented);
    ClassDB::bind_method(D_METHOD("get_frames_dropped", "cam_index"), &HardwareBufferCameraServer::get_frames_dropped);

    ADD_SIGNAL(MethodInfo("frame_presented",
        PropertyInfo(Variant::INT, "cam"),
        PropertyInfo(Variant::OBJECT, "texture", PROPERTY_HINT_RESOURCE_TYPE, "Texture2D")));
    ADD_SIGNAL(MethodInfo("camera_fault_changed",
        PropertyInfo(Variant::INT, "cam"),
        PropertyInfo(Variant::BOOL, "faulted"),
        PropertyInfo(Variant::STRING, "reason")));
}

void HardwareBufferCameraServer::configure(int width, int height) {
    if (width > 0) _width = width;
    if (height > 0) _height = height;
}

bool HardwareBufferCameraServer::attach_to_hub() {
    if (_attached) return true;
    auto& hub = svs::CameraBufferHub::instance();

    for (int i = 0; i < kCamCount; ++i) {
        if (true) {
            Ref<ExternalTexture> ext;
            ext.instantiate();
            ext->set_size(Vector2(static_cast<float>(_width), static_cast<float>(_height)));
            _ext_textures[i] = ext;
            hub.set_gl_texture_id(static_cast<svs::CameraId>(i), static_cast<uint32_t>(ext->get_external_texture_id()));
        }
    }

    _attached = true;
    set_process(true);
    return true;
}

void HardwareBufferCameraServer::_process(double /*delta*/) {
    if (!_attached) return;
    auto& hub = svs::CameraBufferHub::instance();

    for (int i = 0; i < kCamCount; ++i) {
        const auto cam = static_cast<svs::CameraId>(i);

        bool faulted = false;
        std::string reason;
        if (hub.consume_fault_update(cam, faulted, reason)) {
            emit_signal("camera_fault_changed", i, faulted, String::utf8(reason.c_str()));
        }

        svs::FrameDescriptor incoming;
        if (hub.consume_latest(cam, incoming)) {
            _present_frame(i, incoming);
        }
    }
}

void HardwareBufferCameraServer::_present_frame(int cam_idx, svs::FrameDescriptor& next_frame) {
    auto& hub = svs::CameraBufferHub::instance();

    if (next_frame.kind == svs::BufferKind::AndroidHardwareBuffer && _ext_textures[cam_idx].is_valid()) {
        auto& ext = _ext_textures[cam_idx];
        ext->set_size(Vector2(static_cast<float>(next_frame.width), static_cast<float>(next_frame.height)));
        ext->set_external_buffer_id(reinterpret_cast<uint64_t>(next_frame.ahwb_handle));

        // Release previously presented AHardwareBuffer only after GPU points to the new handle.
        hub.release_frame(_active_frames[cam_idx]);
        _active_frames[cam_idx] = std::move(next_frame);
        emit_signal("frame_presented", cam_idx, ext);
        return;
    }

    if (next_frame.kind == svs::BufferKind::LinuxDmaBuf && _ext_textures[cam_idx].is_valid()) {
        // On Linux IVI GLES3/EGL, external EGLImage/DMA-BUF producers bind onto
        // svs_get_gl_texture_id(cam_idx) or import dmabuf_fd via eglCreateImageKHR.
        auto& ext = _ext_textures[cam_idx];
        ext->set_size(Vector2(static_cast<float>(next_frame.width), static_cast<float>(next_frame.height)));
        hub.release_frame(_active_frames[cam_idx]);
        _active_frames[cam_idx] = std::move(next_frame);
        emit_signal("frame_presented", cam_idx, ext);
        return;
    }

    if (next_frame.kind == svs::BufferKind::CpuPixels && !next_frame.cpu_bytes.empty()) {
        const Image::Format fmt = next_frame.format == svs::PixelFormat::RGB888
            ? Image::FORMAT_RGB8
            : Image::FORMAT_RGBA8;
        PackedByteArray bytes;
        bytes.resize(static_cast<int64_t>(next_frame.cpu_bytes.size()));
        std::memcpy(bytes.ptrw(), next_frame.cpu_bytes.data(), next_frame.cpu_bytes.size());

        Ref<Image> img = Image::create_from_data(
            static_cast<int>(next_frame.width),
            static_cast<int>(next_frame.height),
            false,
            fmt,
            bytes
        );

        if (img.is_valid()) {
            if (_cpu_textures[cam_idx].is_null() ||
                _cpu_textures[cam_idx]->get_width() != static_cast<int>(next_frame.width) ||
                _cpu_textures[cam_idx]->get_height() != static_cast<int>(next_frame.height)) {
                _cpu_textures[cam_idx] = ImageTexture::create_from_image(img);
            } else {
                _cpu_textures[cam_idx]->update(img);
            }
            emit_signal("frame_presented", cam_idx, _cpu_textures[cam_idx]);
        }
    }
}

uint64_t HardwareBufferCameraServer::get_frames_presented(int cam_index) const {
    return svs::CameraBufferHub::instance().get_stats(static_cast<svs::CameraId>(cam_index)).frames_consumed;
}

uint64_t HardwareBufferCameraServer::get_frames_dropped(int cam_index) const {
    return svs::CameraBufferHub::instance().get_stats(static_cast<svs::CameraId>(cam_index)).frames_dropped;
}

} // namespace godot
