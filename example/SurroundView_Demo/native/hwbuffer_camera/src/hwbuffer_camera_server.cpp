#include "hwbuffer_camera_server.h"

#include <cstring>
#include <godot_cpp/classes/os.hpp>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/variant/packed_byte_array.hpp>

#if defined(__linux__) || defined(__ANDROID__)
  #include <dlfcn.h>
#endif

namespace godot {

namespace {

#if defined(__linux__) || defined(__ANDROID__)
// Khronos EGL_EXT_image_dma_buf_import & GL_OES_EGL_image_external constants
// (resolved dynamically via dlopen/eglGetProcAddress so builds succeed without EGL headers).
using EglDisplay = void*;
using EglContext = void*;
using EglClientBuffer = void*;
using EglImageKHR = void*;
using EglInt = int32_t;
using GlEnum = uint32_t;
using GlUint = uint32_t;

constexpr EglInt kEglNone = 0x3038;
constexpr EglInt kEglWidth = 0x3057;
constexpr EglInt kEglHeight = 0x3056;
constexpr GlEnum kEglLinuxDmaBufExt = 0x3270;
constexpr EglInt kEglLinuxDrmFourccExt = 0x3271;
constexpr EglInt kEglDmaBufPlane0FdExt = 0x3272;
constexpr EglInt kEglDmaBufPlane0OffsetExt = 0x3273;
constexpr EglInt kEglDmaBufPlane0PitchExt = 0x3274;
constexpr EglInt kEglDmaBufPlane1FdExt = 0x3275;
constexpr EglInt kEglDmaBufPlane1OffsetExt = 0x3276;
constexpr EglInt kEglDmaBufPlane1PitchExt = 0x3277;
constexpr GlEnum kGlTextureExternalOes = 0x8D65;
constexpr uint32_t kDrmFormatNv12 = 0x3231564EU;
constexpr uint32_t kDrmFormatAbgr8888 = 0x34324241U;

struct EglDmaBufProcs {
    using PfnGetCurrentDisplay = EglDisplay (*)();
    using PfnGetProcAddress = void* (*)(const char*);
    using PfnCreateImageKHR = EglImageKHR (*)(EglDisplay, EglContext, GlEnum, EglClientBuffer, const EglInt*);
    using PfnDestroyImageKHR = int (*)(EglDisplay, EglImageKHR);
    using PfnBindTexture = void (*)(GlEnum, GlUint);
    using PfnImageTargetTex2DOES = void (*)(GlEnum, EglImageKHR);

    PfnGetCurrentDisplay get_current_display = nullptr;
    PfnCreateImageKHR create_image = nullptr;
    PfnDestroyImageKHR destroy_image = nullptr;
    PfnBindTexture bind_texture = nullptr;
    PfnImageTargetTex2DOES image_target_tex2d = nullptr;
    bool initialized = false;
    bool ready = false;

    static EglDmaBufProcs& get() {
        static EglDmaBufProcs inst;
        if (!inst.initialized) {
            inst.initialized = true;
            void* lib_egl = ::dlopen("libEGL.so.1", RTLD_LAZY | RTLD_LOCAL);
            if (!lib_egl) lib_egl = ::dlopen("libEGL.so", RTLD_LAZY | RTLD_LOCAL);
            void* lib_gles = ::dlopen("libGLESv2.so.2", RTLD_LAZY | RTLD_LOCAL);
            if (!lib_gles) lib_gles = ::dlopen("libGLESv2.so", RTLD_LAZY | RTLD_LOCAL);
            if (lib_egl) {
                inst.get_current_display = reinterpret_cast<PfnGetCurrentDisplay>(::dlsym(lib_egl, "eglGetCurrentDisplay"));
                auto get_proc = reinterpret_cast<PfnGetProcAddress>(::dlsym(lib_egl, "eglGetProcAddress"));
                if (get_proc) {
                    inst.create_image = reinterpret_cast<PfnCreateImageKHR>(get_proc("eglCreateImageKHR"));
                    inst.destroy_image = reinterpret_cast<PfnDestroyImageKHR>(get_proc("eglDestroyImageKHR"));
                    inst.image_target_tex2d = reinterpret_cast<PfnImageTargetTex2DOES>(get_proc("glEGLImageTargetTexture2DOES"));
                }
            }
            if (lib_gles) {
                inst.bind_texture = reinterpret_cast<PfnBindTexture>(::dlsym(lib_gles, "glBindTexture"));
            }
            inst.ready = inst.get_current_display && inst.create_image && inst.destroy_image &&
                         inst.bind_texture && inst.image_target_tex2d;
        }
        return inst;
    }
};
#endif

} // namespace

HardwareBufferCameraServer::~HardwareBufferCameraServer() {
    auto& hub = svs::CameraBufferHub::instance();
    for (int i = 0; i < kCamCount; ++i) {
        _destroy_egl_image(i);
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
    if (hub.get_freeze_threshold() == 0U) {
        hub.set_freeze_threshold(30U);
    }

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

void HardwareBufferCameraServer::_destroy_egl_image(int cam_idx) {
#if defined(__linux__) || defined(__ANDROID__)
    if (_egl_images[cam_idx] != nullptr) {
        auto& egl = EglDmaBufProcs::get();
        if (egl.ready) {
            EglDisplay dpy = egl.get_current_display();
            if (dpy != nullptr) {
                egl.destroy_image(dpy, _egl_images[cam_idx]);
            }
        }
        _egl_images[cam_idx] = nullptr;
    }
#else
    (void)cam_idx;
#endif
}

bool HardwareBufferCameraServer::_bind_dmabuf_egl_image(int cam_idx, const svs::FrameDescriptor& frame, uint32_t gl_tex_id) {
#if defined(__linux__) || defined(__ANDROID__)
    if (frame.dmabuf_fd < 0 || gl_tex_id == 0U) return false;
    auto& egl = EglDmaBufProcs::get();
    if (!egl.ready) return false;
    EglDisplay dpy = egl.get_current_display();
    if (dpy == nullptr) return false;

    const uint32_t fourcc = frame.drm_fourcc != 0U
        ? frame.drm_fourcc
        : (frame.format == svs::PixelFormat::NV12 ? kDrmFormatNv12 : kDrmFormatAbgr8888);
    const EglInt pitch = static_cast<EglInt>(frame.stride > 0U ? frame.stride : frame.width * 4U);

    EglInt attrs[21];
    int n = 0;
    attrs[n++] = kEglWidth;               attrs[n++] = static_cast<EglInt>(frame.width);
    attrs[n++] = kEglHeight;              attrs[n++] = static_cast<EglInt>(frame.height);
    attrs[n++] = kEglLinuxDrmFourccExt;   attrs[n++] = static_cast<EglInt>(fourcc);
    attrs[n++] = kEglDmaBufPlane0FdExt;   attrs[n++] = static_cast<EglInt>(frame.dmabuf_fd);
    attrs[n++] = kEglDmaBufPlane0OffsetExt; attrs[n++] = 0;
    attrs[n++] = kEglDmaBufPlane0PitchExt;  attrs[n++] = pitch;
    if (fourcc == kDrmFormatNv12) {
        const EglInt y_pitch = static_cast<EglInt>(frame.stride > 0U ? frame.stride : frame.width);
        attrs[n - 1] = y_pitch;
        attrs[n++] = kEglDmaBufPlane1FdExt;     attrs[n++] = static_cast<EglInt>(frame.dmabuf_fd);
        attrs[n++] = kEglDmaBufPlane1OffsetExt; attrs[n++] = static_cast<EglInt>(y_pitch * static_cast<EglInt>(frame.height));
        attrs[n++] = kEglDmaBufPlane1PitchExt;  attrs[n++] = y_pitch;
    }
    attrs[n++] = kEglNone;

    EglImageKHR next_img = egl.create_image(dpy, nullptr, kEglLinuxDmaBufExt, nullptr, attrs);
    if (next_img == nullptr) return false;

    egl.bind_texture(kGlTextureExternalOes, gl_tex_id);
    egl.image_target_tex2d(kGlTextureExternalOes, next_img);
    egl.bind_texture(kGlTextureExternalOes, 0U);

    _destroy_egl_image(cam_idx);
    _egl_images[cam_idx] = next_img;
    return true;
#else
    (void)cam_idx;
    (void)frame;
    (void)gl_tex_id;
    return false;
#endif
}

void HardwareBufferCameraServer::_present_frame(int cam_idx, svs::FrameDescriptor& next_frame) {
    auto& hub = svs::CameraBufferHub::instance();

    if (next_frame.kind == svs::BufferKind::AndroidHardwareBuffer && _ext_textures[cam_idx].is_valid()) {
        auto& ext = _ext_textures[cam_idx];
        ext->set_size(Vector2(static_cast<float>(next_frame.width), static_cast<float>(next_frame.height)));
        ext->set_external_buffer_id(reinterpret_cast<uint64_t>(next_frame.ahwb_handle));

        hub.release_frame(_active_frames[cam_idx]);
        _active_frames[cam_idx] = std::move(next_frame);
        emit_signal("frame_presented", cam_idx, ext);
        return;
    }

    if (next_frame.kind == svs::BufferKind::LinuxDmaBuf && _ext_textures[cam_idx].is_valid()) {
        auto& ext = _ext_textures[cam_idx];
        ext->set_size(Vector2(static_cast<float>(next_frame.width), static_cast<float>(next_frame.height)));
        const auto gl_id = static_cast<uint32_t>(ext->get_external_texture_id());
        hub.set_gl_texture_id(static_cast<svs::CameraId>(cam_idx), gl_id);
        _bind_dmabuf_egl_image(cam_idx, next_frame, gl_id);
        hub.release_frame(_active_frames[cam_idx]);
        _active_frames[cam_idx] = std::move(next_frame);
        emit_signal("frame_presented", cam_idx, ext);
        return;
    }

    if (next_frame.kind == svs::BufferKind::CpuPixels && !next_frame.cpu_bytes.empty()) {
        Image::Format fmt = Image::FORMAT_RGBA8;
        const uint8_t* src_ptr = next_frame.cpu_bytes.data();
        size_t src_len = next_frame.cpu_bytes.size();
        auto& scratch = _rgba_scratch[cam_idx];

        if (next_frame.format == svs::PixelFormat::NV12) {
            if (!svs::convert_nv12_to_rgba8(src_ptr, src_len, next_frame.width, next_frame.height, next_frame.stride, scratch)) {
                return;
            }
            src_ptr = scratch.data();
            src_len = scratch.size();
        } else if (next_frame.format == svs::PixelFormat::YUYV) {
            if (!svs::convert_yuyv_to_rgba8(src_ptr, src_len, next_frame.width, next_frame.height, next_frame.stride, scratch)) {
                return;
            }
            src_ptr = scratch.data();
            src_len = scratch.size();
        } else if (next_frame.format == svs::PixelFormat::RGB888) {
            fmt = Image::FORMAT_RGB8;
            const size_t tight = static_cast<size_t>(next_frame.width) * next_frame.height * 3U;
            if (src_len < tight) return;
            src_len = tight;
        } else {
            const size_t tight = static_cast<size_t>(next_frame.width) * next_frame.height * 4U;
            if (src_len < tight) return;
            if (next_frame.format == svs::PixelFormat::RGBX8888) {
                scratch.assign(src_ptr, src_ptr + tight);
                for (size_t p = 3U; p < tight; p += 4U) scratch[p] = 255U;
                src_ptr = scratch.data();
            }
            src_len = tight;
        }

        PackedByteArray bytes;
        bytes.resize(static_cast<int64_t>(src_len));
        std::memcpy(bytes.ptrw(), src_ptr, src_len);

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
