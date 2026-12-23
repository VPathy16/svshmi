/**
 * sample_cpp_caller.cpp — Example showing ANY external C++ class pushing real
 * HardwareBuffer / DMA-BUF / raw video frames into the Godot Surround View HMI.
 *
 * Compile & run standalone on desktop Linux/macOS/Windows:
 *   cmake -S native/hwbuffer_camera -B build_native && cmake --build build_native
 *   ./build_native/svs_cpp_caller_demo
 */

#include "svs_camera_buffer_api.h"

#include <atomic>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <thread>
#include <vector>

class VehicleCameraHalConsumer {
public:
    // Called from Android EVS / Camera2 NDK AImageReader callback thread:
    void on_android_hardware_buffer(svs::CameraId cam, void* ahwb_ptr, uint32_t w, uint32_t h, uint64_t ts_ns) {
        svs::CameraBufferHub::instance().push_hardware_buffer(
            cam, ahwb_ptr, w, h, svs::PixelFormat::NV12, ts_ns
        );
    }

    // Called from Linux V4L2 / GStreamer DMA-BUF capture thread:
    void on_linux_dmabuf_frame(svs::CameraId cam, int dmabuf_fd, uint32_t w, uint32_t h, uint32_t stride, uint32_t fourcc, uint64_t ts_ns) {
        svs::CameraBufferHub::instance().push_dmabuf(
            cam, dmabuf_fd, w, h, stride, fourcc, svs::PixelFormat::NV12, ts_ns
        );
    }

    // Called from desktop V4L2/OpenCV/FFmpeg test harness:
    void on_cpu_rgba_frame(svs::CameraId cam, const std::vector<uint8_t>& rgba, uint32_t w, uint32_t h, uint64_t ts_ns) {
        svs::CameraBufferHub::instance().push_cpu_frame(
            cam, rgba.data(), rgba.size(), w, h, w * 4, svs::PixelFormat::RGBA8888, ts_ns
        );
    }

    void on_camera_error(svs::CameraId cam, const char* detail) {
        svs::CameraBufferHub::instance().set_camera_fault(cam, true, detail);
    }
};

int main() {
    auto& hub = svs::CameraBufferHub::instance();
    VehicleCameraHalConsumer hal;

    // 1. Push a simulated Android AHardwareBuffer* pointer from a background C++ thread.
    int dummy_ahwb_token = 42;
    std::thread producer([&]() {
        hal.on_android_hardware_buffer(svs::CameraId::Rear, &dummy_ahwb_token, 1280, 800, 1000000ULL);

        // 2. Push a real RGBA CPU frame on Front camera.
        std::vector<uint8_t> rgba(16 * 16 * 4, 0x80);
        hal.on_cpu_rgba_frame(svs::CameraId::Front, rgba, 16, 16, 2000000ULL);
    });
    producer.join();

    // 3. Verify Godot render-thread consumption.
    svs::FrameDescriptor rear_frame;
    const bool got_rear = hub.consume_latest(svs::CameraId::Rear, rear_frame);
    svs::FrameDescriptor front_frame;
    const bool got_front = hub.consume_latest(svs::CameraId::Front, front_frame);

    const auto rear_stats = hub.get_stats(svs::CameraId::Rear);
    std::cout << "Rear consumed=" << got_rear
              << " size=" << rear_frame.width << "x" << rear_frame.height
              << " pushed=" << rear_stats.frames_pushed
              << " Front consumed=" << got_front
              << " bytes=" << front_frame.cpu_bytes.size() << std::endl;

    hub.release_frame(rear_frame);
    hub.release_frame(front_frame);
    return (got_rear && got_front && rear_frame.width == 1280) ? 0 : 1;
}
