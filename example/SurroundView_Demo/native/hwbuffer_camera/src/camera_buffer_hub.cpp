#include "svs_camera_buffer_api.h"

#include <array>
#include <atomic>
#include <cstring>
#include <mutex>

#if defined(__ANDROID__)
  #include <android/hardware_buffer.h>
#endif

#if !defined(_WIN32)
  #include <unistd.h>
#endif

namespace svs {

namespace {

constexpr size_t kCamCount = static_cast<size_t>(CameraId::Count);

inline bool valid_cam(CameraId cam) {
    const int32_t idx = static_cast<int32_t>(cam);
    return idx >= 0 && idx < static_cast<int32_t>(CameraId::Count);
}

inline void release_native_handle(FrameDescriptor& frame) {
#if defined(__ANDROID__)
    if (frame.kind == BufferKind::AndroidHardwareBuffer && frame.ahwb_handle != nullptr) {
        AHardwareBuffer_release(reinterpret_cast<AHardwareBuffer*>(frame.ahwb_handle));
    }
#endif
    frame.ahwb_handle = nullptr;

#if !defined(_WIN32)
    if (frame.kind == BufferKind::LinuxDmaBuf && frame.dmabuf_fd >= 0) {
        ::close(frame.dmabuf_fd);
    }
#endif
    frame.dmabuf_fd = -1;
    frame.kind = BufferKind::None;
}

struct CameraSlot {
    mutable std::mutex mutex;
    FrameDescriptor pending;
    bool has_pending = false;
    uint64_t next_sequence = 1;
    CameraStats stats;
    bool fault_dirty = false;
    std::atomic<uint32_t> gl_tex_id{0};
};

} // namespace

struct CameraBufferHub::Impl {
    std::array<CameraSlot, kCamCount> slots;
};

CameraBufferHub& CameraBufferHub::instance() {
    static CameraBufferHub hub;
    return hub;
}

CameraBufferHub::CameraBufferHub() : _impl(new Impl()) {}

CameraBufferHub::~CameraBufferHub() {
    reset();
    delete _impl;
    _impl = nullptr;
}

bool CameraBufferHub::push_hardware_buffer(
    CameraId cam,
    void* ahardware_buffer,
    uint32_t width,
    uint32_t height,
    PixelFormat format,
    uint64_t timestamp_ns
) {
    if (!valid_cam(cam) || ahardware_buffer == nullptr || width == 0 || height == 0) {
        return false;
    }

#if defined(__ANDROID__)
    AHardwareBuffer_acquire(reinterpret_cast<AHardwareBuffer*>(ahardware_buffer));
#endif

    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);

    if (slot.has_pending) {
        release_native_handle(slot.pending);
        slot.stats.frames_dropped++;
    }

    slot.pending.cam = cam;
    slot.pending.kind = BufferKind::AndroidHardwareBuffer;
    slot.pending.format = format;
    slot.pending.width = width;
    slot.pending.height = height;
    slot.pending.stride = width;
    slot.pending.timestamp_ns = timestamp_ns;
    slot.pending.sequence = slot.next_sequence++;
    slot.pending.ahwb_handle = ahardware_buffer;
    slot.pending.dmabuf_fd = -1;
    slot.pending.drm_fourcc = 0;
    slot.has_pending = true;

    slot.stats.frames_pushed++;
    slot.stats.last_timestamp_ns = timestamp_ns;
    slot.stats.width = width;
    slot.stats.height = height;
    slot.stats.active_kind = BufferKind::AndroidHardwareBuffer;
    return true;
}

bool CameraBufferHub::push_dmabuf(
    CameraId cam,
    int dmabuf_fd,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    uint32_t drm_fourcc,
    PixelFormat format,
    uint64_t timestamp_ns
) {
    if (!valid_cam(cam) || dmabuf_fd < 0 || width == 0 || height == 0) {
        return false;
    }

    int owned_fd = dmabuf_fd;
#if !defined(_WIN32)
    owned_fd = ::dup(dmabuf_fd);
    if (owned_fd < 0) {
        return false;
    }
#endif

    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);

    if (slot.has_pending) {
        release_native_handle(slot.pending);
        slot.stats.frames_dropped++;
    }

    slot.pending.cam = cam;
    slot.pending.kind = BufferKind::LinuxDmaBuf;
    slot.pending.format = format;
    slot.pending.width = width;
    slot.pending.height = height;
    slot.pending.stride = stride > 0 ? stride : width;
    slot.pending.timestamp_ns = timestamp_ns;
    slot.pending.sequence = slot.next_sequence++;
    slot.pending.ahwb_handle = nullptr;
    slot.pending.dmabuf_fd = owned_fd;
    slot.pending.drm_fourcc = drm_fourcc;
    slot.has_pending = true;

    slot.stats.frames_pushed++;
    slot.stats.last_timestamp_ns = timestamp_ns;
    slot.stats.width = width;
    slot.stats.height = height;
    slot.stats.active_kind = BufferKind::LinuxDmaBuf;
    return true;
}

bool CameraBufferHub::push_cpu_frame(
    CameraId cam,
    const uint8_t* data,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    PixelFormat format,
    uint64_t timestamp_ns
) {
    if (!valid_cam(cam) || data == nullptr || size_bytes == 0 || width == 0 || height == 0) {
        return false;
    }

    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);

    if (slot.has_pending) {
        release_native_handle(slot.pending);
        slot.stats.frames_dropped++;
    }

    slot.pending.cam = cam;
    slot.pending.kind = BufferKind::CpuPixels;
    slot.pending.format = format;
    slot.pending.width = width;
    slot.pending.height = height;
    slot.pending.stride = stride > 0 ? stride : width;
    slot.pending.timestamp_ns = timestamp_ns;
    slot.pending.sequence = slot.next_sequence++;
    slot.pending.ahwb_handle = nullptr;
    slot.pending.dmabuf_fd = -1;
    slot.pending.drm_fourcc = 0;
    slot.pending.cpu_bytes.resize(size_bytes);
    std::memcpy(slot.pending.cpu_bytes.data(), data, size_bytes);
    slot.has_pending = true;

    slot.stats.frames_pushed++;
    slot.stats.last_timestamp_ns = timestamp_ns;
    slot.stats.width = width;
    slot.stats.height = height;
    slot.stats.active_kind = BufferKind::CpuPixels;
    return true;
}

void CameraBufferHub::set_camera_fault(CameraId cam, bool faulted, const char* reason) {
    if (!valid_cam(cam)) return;
    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);
    const std::string next_reason = reason ? reason : "";
    if (slot.stats.faulted == faulted && slot.stats.fault_reason == next_reason) return;
    slot.stats.faulted = faulted;
    slot.stats.fault_reason = next_reason;
    slot.fault_dirty = true;
}

bool CameraBufferHub::consume_latest(CameraId cam, FrameDescriptor& out_frame) {
    if (!valid_cam(cam)) return false;
    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);
    if (!slot.has_pending) return false;

    release_native_handle(out_frame);
    out_frame.cam = slot.pending.cam;
    out_frame.kind = slot.pending.kind;
    out_frame.format = slot.pending.format;
    out_frame.width = slot.pending.width;
    out_frame.height = slot.pending.height;
    out_frame.stride = slot.pending.stride;
    out_frame.timestamp_ns = slot.pending.timestamp_ns;
    out_frame.sequence = slot.pending.sequence;
    out_frame.ahwb_handle = slot.pending.ahwb_handle;
    out_frame.dmabuf_fd = slot.pending.dmabuf_fd;
    out_frame.drm_fourcc = slot.pending.drm_fourcc;
    if (slot.pending.kind == BufferKind::CpuPixels) {
        out_frame.cpu_bytes.swap(slot.pending.cpu_bytes);
    }

    slot.pending.ahwb_handle = nullptr;
    slot.pending.dmabuf_fd = -1;
    slot.pending.kind = BufferKind::None;
    slot.has_pending = false;
    slot.stats.frames_consumed++;
    return true;
}

bool CameraBufferHub::consume_fault_update(CameraId cam, bool& out_faulted, std::string& out_reason) {
    if (!valid_cam(cam)) return false;
    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);
    if (!slot.fault_dirty) return false;
    out_faulted = slot.stats.faulted;
    out_reason = slot.stats.fault_reason;
    slot.fault_dirty = false;
    return true;
}

void CameraBufferHub::release_frame(FrameDescriptor& frame) {
    release_native_handle(frame);
}

void CameraBufferHub::set_gl_texture_id(CameraId cam, uint32_t gl_tex_id) {
    if (!valid_cam(cam)) return;
    _impl->slots[static_cast<size_t>(cam)].gl_tex_id.store(gl_tex_id, std::memory_order_release);
}

uint32_t CameraBufferHub::get_gl_texture_id(CameraId cam) const {
    if (!valid_cam(cam)) return 0;
    return _impl->slots[static_cast<size_t>(cam)].gl_tex_id.load(std::memory_order_acquire);
}

CameraStats CameraBufferHub::get_stats(CameraId cam) const {
    if (!valid_cam(cam)) return CameraStats{};
    const CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);
    return slot.stats;
}

void CameraBufferHub::reset() {
    for (auto& slot : _impl->slots) {
        std::lock_guard<std::mutex> lock(slot.mutex);
        release_native_handle(slot.pending);
        slot.pending.cpu_bytes.clear();
        slot.has_pending = false;
        slot.stats = CameraStats{};
        slot.fault_dirty = false;
        slot.gl_tex_id.store(0, std::memory_order_release);
    }
}

} // namespace svs

extern "C" {

int svs_push_ahardware_buffer(
    int32_t cam_id,
    void* ahardware_buffer,
    uint32_t width,
    uint32_t height,
    int32_t pixel_format,
    uint64_t timestamp_ns
) {
    return svs::CameraBufferHub::instance().push_hardware_buffer(
        static_cast<svs::CameraId>(cam_id),
        ahardware_buffer,
        width,
        height,
        static_cast<svs::PixelFormat>(pixel_format),
        timestamp_ns
    ) ? 1 : 0;
}

int svs_push_dmabuf(
    int32_t cam_id,
    int dmabuf_fd,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    uint32_t drm_fourcc,
    int32_t pixel_format,
    uint64_t timestamp_ns
) {
    return svs::CameraBufferHub::instance().push_dmabuf(
        static_cast<svs::CameraId>(cam_id),
        dmabuf_fd,
        width,
        height,
        stride,
        drm_fourcc,
        static_cast<svs::PixelFormat>(pixel_format),
        timestamp_ns
    ) ? 1 : 0;
}

int svs_push_cpu_frame(
    int32_t cam_id,
    const uint8_t* data,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    int32_t pixel_format,
    uint64_t timestamp_ns
) {
    return svs::CameraBufferHub::instance().push_cpu_frame(
        static_cast<svs::CameraId>(cam_id),
        data,
        size_bytes,
        width,
        height,
        stride,
        static_cast<svs::PixelFormat>(pixel_format),
        timestamp_ns
    ) ? 1 : 0;
}

void svs_set_camera_fault(int32_t cam_id, int faulted, const char* reason) {
    svs::CameraBufferHub::instance().set_camera_fault(
        static_cast<svs::CameraId>(cam_id),
        faulted != 0,
        reason
    );
}

uint32_t svs_get_gl_texture_id(int32_t cam_id) {
    return svs::CameraBufferHub::instance().get_gl_texture_id(static_cast<svs::CameraId>(cam_id));
}

} // extern "C"

