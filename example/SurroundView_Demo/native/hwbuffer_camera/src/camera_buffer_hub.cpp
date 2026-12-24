#include "svs_camera_buffer_api.h"

#include <algorithm>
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
constexpr const char* kFrozenCrcReason = "Frozen camera stream (identical frame CRC64)";
constexpr const char* kFrozenTsReason = "Frozen camera stream (stagnant hardware timestamp)";

inline bool valid_cam(CameraId cam) {
    const int32_t idx = static_cast<int32_t>(cam);
    return idx >= 0 && idx < static_cast<int32_t>(CameraId::Count);
}

inline uint8_t clamp_u8(int v) {
    return static_cast<uint8_t>(v < 0 ? 0 : (v > 255 ? 255 : v));
}

inline void bt709_yuv_to_rgba(uint8_t y_val, uint8_t u_val, uint8_t v_val, uint8_t* dst) {
    int c = static_cast<int>(y_val) - 16;
    if (c < 0) c = 0;
    const int d = static_cast<int>(u_val) - 128;
    const int e = static_cast<int>(v_val) - 128;
    const int y_scaled = 298 * c + 128;
    dst[0] = clamp_u8((y_scaled + 459 * e) >> 8);
    dst[1] = clamp_u8((y_scaled - 55 * d - 136 * e) >> 8);
    dst[2] = clamp_u8((y_scaled + 541 * d) >> 8);
    dst[3] = 255U;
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

inline void update_freeze_watchdog(CameraSlot& slot, bool is_identical, uint32_t limit, const char* reason) {
    if (is_identical) {
        slot.stats.frozen_repeats++;
    } else {
        slot.stats.frozen_repeats = 0;
    }
    if (limit == 0U) return;
    if (slot.stats.frozen_repeats + 1U >= limit) {
        if (!slot.stats.faulted) {
            slot.stats.faulted = true;
            slot.stats.fault_reason = reason;
            slot.fault_dirty = true;
        }
    } else if (slot.stats.frozen_repeats == 0U && slot.stats.faulted &&
               (slot.stats.fault_reason == kFrozenCrcReason || slot.stats.fault_reason == kFrozenTsReason)) {
        slot.stats.faulted = false;
        slot.stats.fault_reason.clear();
        slot.fault_dirty = true;
    }
}

} // namespace

bool convert_nv12_to_rgba8(
    const uint8_t* nv12,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    std::vector<uint8_t>& out_rgba
) {
    if (nv12 == nullptr || width < 2U || height < 2U || (width & 1U) != 0U || (height & 1U) != 0U) {
        return false;
    }
    const uint32_t row_stride = stride >= width ? stride : width;
    const size_t y_plane_bytes = static_cast<size_t>(row_stride) * height;
    const size_t uv_plane_bytes = static_cast<size_t>(row_stride) * (height / 2U);
    if (size_bytes < y_plane_bytes + uv_plane_bytes) {
        return false;
    }
    out_rgba.resize(static_cast<size_t>(width) * height * 4U);
    for (uint32_t py = 0; py < height; ++py) {
        const uint8_t* y_row = nv12 + static_cast<size_t>(py) * row_stride;
        const uint8_t* uv_row = nv12 + y_plane_bytes + static_cast<size_t>(py / 2U) * row_stride;
        uint8_t* dst_row = out_rgba.data() + static_cast<size_t>(py) * width * 4U;
        for (uint32_t px = 0; px < width; px += 2U) {
            const uint8_t u_val = uv_row[px];
            const uint8_t v_val = uv_row[px + 1U];
            bt709_yuv_to_rgba(y_row[px], u_val, v_val, dst_row + static_cast<size_t>(px) * 4U);
            bt709_yuv_to_rgba(y_row[px + 1U], u_val, v_val, dst_row + static_cast<size_t>(px + 1U) * 4U);
        }
    }
    return true;
}

bool convert_yuyv_to_rgba8(
    const uint8_t* yuyv,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    std::vector<uint8_t>& out_rgba
) {
    if (yuyv == nullptr || width < 2U || height < 1U || (width & 1U) != 0U) {
        return false;
    }
    const uint32_t min_stride = width * 2U;
    const uint32_t row_stride = stride >= min_stride ? stride : min_stride;
    if (size_bytes < static_cast<size_t>(row_stride) * height) {
        return false;
    }
    out_rgba.resize(static_cast<size_t>(width) * height * 4U);
    for (uint32_t py = 0; py < height; ++py) {
        const uint8_t* src_row = yuyv + static_cast<size_t>(py) * row_stride;
        uint8_t* dst_row = out_rgba.data() + static_cast<size_t>(py) * width * 4U;
        for (uint32_t px = 0; px < width; px += 2U) {
            const uint8_t* pair = src_row + static_cast<size_t>(px) * 2U;
            const uint8_t y0 = pair[0];
            const uint8_t u0 = pair[1];
            const uint8_t y1 = pair[2];
            const uint8_t v0 = pair[3];
            bt709_yuv_to_rgba(y0, u0, v0, dst_row + static_cast<size_t>(px) * 4U);
            bt709_yuv_to_rgba(y1, u0, v0, dst_row + static_cast<size_t>(px + 1U) * 4U);
        }
    }
    return true;
}

uint64_t compute_frame_fingerprint64(const uint8_t* data, size_t size_bytes) {
    if (data == nullptr || size_bytes == 0U) return 0ULL;
    uint64_t hash = 0xcbf29ce484222325ULL ^ static_cast<uint64_t>(size_bytes);
    constexpr uint64_t kPrime = 0x100000001b3ULL;
    if (size_bytes <= 65536U) {
        size_t i = 0U;
        for (; i + 8U <= size_bytes; i += 8U) {
            uint64_t word = 0ULL;
            std::memcpy(&word, data + i, sizeof(word));
            hash ^= word;
            hash *= kPrime;
        }
        for (; i < size_bytes; ++i) {
            hash ^= static_cast<uint64_t>(data[i]);
            hash *= kPrime;
        }
        return hash;
    }
    constexpr size_t kSamples = 512U;
    const size_t span = size_bytes - 8U;
    for (size_t s = 0; s < kSamples; ++s) {
        const size_t offset = (s * span) / (kSamples - 1U);
        uint64_t word = 0ULL;
        std::memcpy(&word, data + offset, sizeof(word));
        hash ^= word;
        hash *= kPrime;
    }
    return hash;
}

struct CameraBufferHub::Impl {
    std::array<CameraSlot, kCamCount> slots;
    std::atomic<uint32_t> freeze_threshold{0};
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

void CameraBufferHub::set_freeze_threshold(uint32_t identical_frame_limit) {
    _impl->freeze_threshold.store(identical_frame_limit, std::memory_order_release);
}

uint32_t CameraBufferHub::get_freeze_threshold() const {
    return _impl->freeze_threshold.load(std::memory_order_acquire);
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

    const bool stagnant_ts = slot.stats.frames_pushed > 0ULL && timestamp_ns > 0ULL && timestamp_ns == slot.stats.last_timestamp_ns;
    update_freeze_watchdog(slot, stagnant_ts, _impl->freeze_threshold.load(std::memory_order_relaxed), kFrozenTsReason);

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

    const bool stagnant_ts = slot.stats.frames_pushed > 0ULL && timestamp_ns > 0ULL && timestamp_ns == slot.stats.last_timestamp_ns;
    update_freeze_watchdog(slot, stagnant_ts, _impl->freeze_threshold.load(std::memory_order_relaxed), kFrozenTsReason);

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

    const uint64_t crc = compute_frame_fingerprint64(data, size_bytes);

    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);

    if (slot.has_pending) {
        release_native_handle(slot.pending);
        slot.stats.frames_dropped++;
    }

    const bool same_crc = slot.stats.frames_pushed > 0ULL && crc == slot.stats.last_frame_crc64;
    update_freeze_watchdog(slot, same_crc, _impl->freeze_threshold.load(std::memory_order_relaxed), kFrozenCrcReason);
    slot.stats.last_frame_crc64 = crc;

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
    _impl->freeze_threshold.store(0U, std::memory_order_release);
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

void svs_set_freeze_threshold(uint32_t identical_frame_limit) {
    svs::CameraBufferHub::instance().set_freeze_threshold(identical_frame_limit);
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

