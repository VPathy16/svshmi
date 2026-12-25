#include "svs_v4l2_capture.h"

#include <cstring>
#include <mutex>
#include <thread>
#include <vector>

#if defined(__linux__)
  #include <cerrno>
  #include <ctime>
  #include <fcntl.h>
  #include <linux/videodev2.h>
  #include <poll.h>
  #include <sys/ioctl.h>
  #include <sys/mman.h>
  #include <unistd.h>
#endif

namespace svs {

namespace {
constexpr uint32_t make_fourcc(char a, char b, char c, char d) noexcept {
    return static_cast<uint32_t>(static_cast<uint8_t>(a)) |
           (static_cast<uint32_t>(static_cast<uint8_t>(b)) << 8U) |
           (static_cast<uint32_t>(static_cast<uint8_t>(c)) << 16U) |
           (static_cast<uint32_t>(static_cast<uint8_t>(d)) << 24U);
}

#if defined(__linux__)
int xioctl(int fd, unsigned long request, void* arg) noexcept {
    int r = 0;
    do {
        r = ::ioctl(fd, request, arg);
    } while (r == -1 && errno == EINTR);
    return r;
}
#endif
} // namespace

uint32_t v4l2_fourcc_for_format(PixelFormat fmt) noexcept {
    switch (fmt) {
        case PixelFormat::NV12: return make_fourcc('N', 'V', '1', '2');
        case PixelFormat::YUYV: return make_fourcc('Y', 'U', 'Y', 'V');
        case PixelFormat::RGB888: return make_fourcc('R', 'G', 'B', '3');
        case PixelFormat::RGBX8888: return make_fourcc('X', 'B', '2', '4');
        case PixelFormat::RGBA8888:
        default: return make_fourcc('A', 'B', '2', '4');
    }
}

uint32_t drm_fourcc_for_format(PixelFormat fmt) noexcept {
    switch (fmt) {
        case PixelFormat::NV12: return make_fourcc('N', 'V', '1', '2');
        case PixelFormat::YUYV: return make_fourcc('Y', 'U', 'Y', 'V');
        case PixelFormat::RGB888: return make_fourcc('R', 'G', '2', '4');
        case PixelFormat::RGBX8888: return make_fourcc('X', 'B', '2', '4');
        case PixelFormat::RGBA8888:
        default: return make_fourcc('A', 'B', '2', '4');
    }
}

PixelFormat pixel_format_from_v4l2_fourcc(uint32_t fourcc) noexcept {
    if (fourcc == make_fourcc('N', 'V', '1', '2')) return PixelFormat::NV12;
    if (fourcc == make_fourcc('Y', 'U', 'Y', 'V')) return PixelFormat::YUYV;
    if (fourcc == make_fourcc('R', 'G', 'B', '3')) return PixelFormat::RGB888;
    if (fourcc == make_fourcc('X', 'B', '2', '4') || fourcc == make_fourcc('B', 'G', 'R', '4')) return PixelFormat::RGBX8888;
    return PixelFormat::RGBA8888;
}

struct V4l2DmaBufCapture::Impl {
    struct RingSlot {
        void* mmap_ptr = nullptr;
        size_t length = 0U;
        int exp_dmabuf_fd = -1;
    };

    int fd = -1;
    V4l2CaptureConfig cfg;
    uint32_t negotiated_stride = 0U;
    uint32_t negotiated_drm_fourcc = 0U;
    PixelFormat negotiated_format = PixelFormat::NV12;
    std::vector<RingSlot> ring;
    std::atomic<bool> running{false};
    std::atomic<bool> zero_copy_dmabuf{false};
    std::atomic<uint64_t> captured{0ULL};
    mutable std::mutex err_mutex;
    std::string error;
    std::thread worker;

    void set_error(const std::string& msg) {
        std::lock_guard<std::mutex> lock(err_mutex);
        error = msg;
    }

    void cleanup_device() {
#if defined(__linux__)
        if (fd >= 0) {
            v4l2_buf_type type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
            (void)xioctl(fd, VIDIOC_STREAMOFF, &type);
        }
        for (auto& slot : ring) {
            if (slot.exp_dmabuf_fd >= 0) {
                ::close(slot.exp_dmabuf_fd);
                slot.exp_dmabuf_fd = -1;
            }
            if (slot.mmap_ptr != nullptr && slot.mmap_ptr != MAP_FAILED && slot.length > 0U) {
                ::munmap(slot.mmap_ptr, slot.length);
                slot.mmap_ptr = nullptr;
            }
        }
        ring.clear();
        if (fd >= 0) {
            ::close(fd);
            fd = -1;
        }
#endif
    }
};

V4l2DmaBufCapture::V4l2DmaBufCapture() : _impl(std::make_unique<Impl>()) {}

V4l2DmaBufCapture::~V4l2DmaBufCapture() {
    stop();
}

V4l2DeviceProbe V4l2DmaBufCapture::probe_device(const std::string& device_path) {
    V4l2DeviceProbe out;
#if defined(__linux__)
    if (device_path.empty()) {
        out.error = "Empty V4L2 device path";
        return out;
    }
    const int fd = ::open(device_path.c_str(), O_RDWR | O_NONBLOCK | O_CLOEXEC);
    if (fd < 0) {
        out.error = std::strerror(errno);
        return out;
    }
    out.accessible = true;
    v4l2_capability cap{};
    if (xioctl(fd, VIDIOC_QUERYCAP, &cap) == 0) {
        const uint32_t caps = (cap.capabilities & V4L2_CAP_DEVICE_CAPS) != 0U ? cap.device_caps : cap.capabilities;
        out.supports_video_capture = (caps & V4L2_CAP_VIDEO_CAPTURE) != 0U;
        out.supports_streaming = (caps & V4L2_CAP_STREAMING) != 0U;
        out.driver_name = reinterpret_cast<const char*>(cap.driver);
        out.card_name = reinterpret_cast<const char*>(cap.card);
    } else {
        out.error = std::strerror(errno);
    }
    ::close(fd);
#else
    (void)device_path;
    out.error = "V4L2 supported on Linux targets only";
#endif
    return out;
}

bool V4l2DmaBufCapture::start(const V4l2CaptureConfig& cfg) {
    stop();
#if defined(__linux__)
    if (cfg.device_path.empty() || cfg.width < 2U || cfg.height < 2U) {
        _impl->set_error("Invalid V4L2 capture configuration");
        return false;
    }
    const int fd = ::open(cfg.device_path.c_str(), O_RDWR | O_NONBLOCK | O_CLOEXEC);
    if (fd < 0) {
        _impl->set_error(std::string("open(") + cfg.device_path + ") failed: " + std::strerror(errno));
        CameraBufferHub::instance().set_camera_fault(cfg.camera, true, "V4L2 device open failed");
        return false;
    }
    _impl->fd = fd;
    _impl->cfg = cfg;

    v4l2_format fmt{};
    fmt.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    fmt.fmt.pix.width = cfg.width;
    fmt.fmt.pix.height = cfg.height;
    fmt.fmt.pix.pixelformat = v4l2_fourcc_for_format(cfg.format);
    fmt.fmt.pix.field = V4L2_FIELD_NONE;
    if (xioctl(fd, VIDIOC_S_FMT, &fmt) < 0) {
        _impl->set_error(std::string("VIDIOC_S_FMT failed: ") + std::strerror(errno));
        _impl->cleanup_device();
        CameraBufferHub::instance().set_camera_fault(cfg.camera, true, "V4L2 format negotiation failed");
        return false;
    }

    _impl->cfg.width = fmt.fmt.pix.width;
    _impl->cfg.height = fmt.fmt.pix.height;
    _impl->negotiated_format = pixel_format_from_v4l2_fourcc(fmt.fmt.pix.pixelformat);
    _impl->negotiated_drm_fourcc = drm_fourcc_for_format(_impl->negotiated_format);
    _impl->negotiated_stride = fmt.fmt.pix.bytesperline > 0U ? fmt.fmt.pix.bytesperline : fmt.fmt.pix.width;

    v4l2_requestbuffers req{};
    req.count = cfg.ring_buffers >= 2U ? cfg.ring_buffers : 4U;
    req.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    req.memory = V4L2_MEMORY_MMAP;
    if (xioctl(fd, VIDIOC_REQBUFS, &req) < 0 || req.count < 2U) {
        _impl->set_error("VIDIOC_REQBUFS failed");
        _impl->cleanup_device();
        return false;
    }

    _impl->ring.resize(req.count);
    bool all_expbuf = cfg.prefer_dmabuf_expbuf;
    for (uint32_t i = 0U; i < req.count; ++i) {
        v4l2_buffer buf{};
        buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
        buf.memory = V4L2_MEMORY_MMAP;
        buf.index = i;
        if (xioctl(fd, VIDIOC_QUERYBUF, &buf) < 0) {
            _impl->set_error("VIDIOC_QUERYBUF failed");
            _impl->cleanup_device();
            return false;
        }
        _impl->ring[i].length = buf.length;
        if (all_expbuf) {
            v4l2_exportbuffer exp{};
            exp.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
            exp.index = i;
            exp.flags = O_CLOEXEC | O_RDONLY;
            if (xioctl(fd, VIDIOC_EXPBUF, &exp) == 0 && exp.fd >= 0) {
                _impl->ring[i].exp_dmabuf_fd = exp.fd;
            } else {
                all_expbuf = false;
            }
        }
        void* mapped = ::mmap(nullptr, buf.length, PROT_READ | PROT_WRITE, MAP_SHARED, fd, buf.m.offset);
        if (mapped != MAP_FAILED) {
            _impl->ring[i].mmap_ptr = mapped;
        } else if (!all_expbuf) {
            _impl->set_error("mmap fallback failed");
            _impl->cleanup_device();
            return false;
        }
        if (xioctl(fd, VIDIOC_QBUF, &buf) < 0) {
            _impl->set_error("Initial VIDIOC_QBUF failed");
            _impl->cleanup_device();
            return false;
        }
    }

    v4l2_buf_type type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    if (xioctl(fd, VIDIOC_STREAMON, &type) < 0) {
        _impl->set_error("VIDIOC_STREAMON failed");
        _impl->cleanup_device();
        return false;
    }

    _impl->zero_copy_dmabuf.store(all_expbuf, std::memory_order_relaxed);
    _impl->running.store(true, std::memory_order_release);
    CameraBufferHub::instance().set_camera_fault(cfg.camera, false, "");

    _impl->worker = std::thread([this]() {
        while (_impl->running.load(std::memory_order_acquire)) {
            pollfd pfd{};
            pfd.fd = _impl->fd;
            pfd.events = POLLIN;
            const int pr = ::poll(&pfd, 1, 150);
            if (pr <= 0) continue;

            v4l2_buffer buf{};
            buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
            buf.memory = V4L2_MEMORY_MMAP;
            if (xioctl(_impl->fd, VIDIOC_DQBUF, &buf) < 0) {
                if (errno == EAGAIN) continue;
                CameraBufferHub::instance().set_camera_fault(_impl->cfg.camera, true, "V4L2 VIDIOC_DQBUF link lost");
                break;
            }

            uint64_t ts_ns = static_cast<uint64_t>(buf.timestamp.tv_sec) * 1000000000ULL +
                             static_cast<uint64_t>(buf.timestamp.tv_usec) * 1000ULL;
            if (ts_ns == 0ULL) {
                timespec ts{};
                ::clock_gettime(CLOCK_MONOTONIC, &ts);
                ts_ns = static_cast<uint64_t>(ts.tv_sec) * 1000000000ULL + static_cast<uint64_t>(ts.tv_nsec);
            }

            if (buf.index < _impl->ring.size()) {
                const auto& slot = _impl->ring[buf.index];
                if (_impl->zero_copy_dmabuf.load(std::memory_order_relaxed) && slot.exp_dmabuf_fd >= 0) {
                    CameraBufferHub::instance().push_dmabuf(
                        _impl->cfg.camera,
                        slot.exp_dmabuf_fd,
                        _impl->cfg.width,
                        _impl->cfg.height,
                        _impl->negotiated_stride,
                        _impl->negotiated_drm_fourcc,
                        _impl->negotiated_format,
                        ts_ns
                    );
                } else if (slot.mmap_ptr != nullptr) {
                    const size_t used = buf.bytesused > 0U ? static_cast<size_t>(buf.bytesused) : slot.length;
                    CameraBufferHub::instance().push_cpu_frame(
                        _impl->cfg.camera,
                        static_cast<const uint8_t*>(slot.mmap_ptr),
                        used,
                        _impl->cfg.width,
                        _impl->cfg.height,
                        _impl->negotiated_stride,
                        _impl->negotiated_format,
                        ts_ns
                    );
                }
                _impl->captured.fetch_add(1ULL, std::memory_order_relaxed);
            }
            (void)xioctl(_impl->fd, VIDIOC_QBUF, &buf);
        }
    });
    return true;
#else
    (void)cfg;
    _impl->set_error("V4L2 supported on Linux targets only");
    return false;
#endif
}

void V4l2DmaBufCapture::stop() {
    if (_impl->running.exchange(false, std::memory_order_acq_rel)) {
        if (_impl->worker.joinable()) {
            _impl->worker.join();
        }
    }
    _impl->cleanup_device();
}

bool V4l2DmaBufCapture::is_running() const noexcept {
    return _impl->running.load(std::memory_order_acquire);
}

bool V4l2DmaBufCapture::using_zero_copy_dmabuf() const noexcept {
    return _impl->zero_copy_dmabuf.load(std::memory_order_relaxed);
}

uint64_t V4l2DmaBufCapture::frames_captured() const noexcept {
    return _impl->captured.load(std::memory_order_relaxed);
}

std::string V4l2DmaBufCapture::last_error() const {
    std::lock_guard<std::mutex> lock(_impl->err_mutex);
    return _impl->error;
}

} // namespace svs
