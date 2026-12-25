#include "svs_aaos_evs_adapter.h"
#include "svs_camera_buffer_api.h"
#include "svs_socketcan_bridge.h"
#include "svs_v4l2_capture.h"

#include <array>
#include <chrono>
#include <csignal>
#include <cstdlib>
#include <iostream>
#include <string>
#include <thread>

namespace {
volatile std::sig_atomic_t g_stop = 0;
void handle_sigint(int) { g_stop = 1; }
} // namespace

int main(int argc, char** argv) {
    std::array<std::string, 4> devs = {"/dev/video0", "/dev/video1", "/dev/video2", "/dev/video3"};
    std::string can_if = "can0";
    uint16_t udp_port = 45770U;
    bool probe_only = false;

    for (int i = 1; i < argc; ++i) {
        const std::string arg = argv[i];
        if (arg == "--probe" || arg == "--dry-run") {
            probe_only = true;
        } else if (arg == "--front" && i + 1 < argc) {
            devs[0] = argv[++i];
        } else if (arg == "--rear" && i + 1 < argc) {
            devs[1] = argv[++i];
        } else if (arg == "--left" && i + 1 < argc) {
            devs[2] = argv[++i];
        } else if (arg == "--right" && i + 1 < argc) {
            devs[3] = argv[++i];
        } else if (arg == "--can" && i + 1 < argc) {
            can_if = argv[++i];
        } else if (arg == "--udp-port" && i + 1 < argc) {
            udp_port = static_cast<uint16_t>(std::atoi(argv[++i]));
        }
    }

    std::cout << "[SVS Target Bring-Up Daemon] Project=SurroundView_Demo Resolution=1280x800@30 Format=NV12\n";
    const char* labels[4] = {"Front", "Rear", "Left", "Right"};
    for (size_t i = 0U; i < 4U; ++i) {
        const auto probe = svs::V4l2DmaBufCapture::probe_device(devs[i]);
        std::cout << "  V4L2[" << labels[i] << "] " << devs[i] << ": "
                  << (probe.accessible ? ("READY (" + probe.driver_name + " / " + probe.card_name + ")") : ("UNAVAILABLE (" + probe.error + ")"))
                  << "\n";
    }
    if (probe_only) {
        return 0;
    }

    std::signal(SIGINT, handle_sigint);
    std::signal(SIGTERM, handle_sigint);

    std::array<svs::V4l2DmaBufCapture, 4> cams;
    for (size_t i = 0U; i < 4U; ++i) {
        svs::V4l2CaptureConfig cfg;
        cfg.device_path = devs[i];
        cfg.camera = static_cast<svs::CameraId>(i);
        if (cams[i].start(cfg)) {
            std::cout << "  Started " << labels[i] << " (" << (cams[i].using_zero_copy_dmabuf() ? "Zero-Copy VIDIOC_EXPBUF DMA-BUF" : "mmap CPU fallback") << ")\n";
        }
    }

    svs::SocketCanBridge can_bridge;
    if (can_bridge.start(can_if, udp_port)) {
        std::cout << "  Started SocketCAN bridge on " << can_if << " -> 127.0.0.1:" << udp_port << "\n";
    } else {
        std::cout << "  SocketCAN (" << can_if << ") inactive: " << can_bridge.last_error() << "\n";
    }

    while (g_stop == 0) {
        std::this_thread::sleep_for(std::chrono::milliseconds(200));
    }

    can_bridge.stop();
    for (auto& c : cams) c.stop();
    return 0;
}
