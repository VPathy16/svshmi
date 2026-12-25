#include "svs_aaos_evs_adapter.h"

#if defined(__ANDROID__)
  #include <android/hardware_buffer.h>
#endif

namespace svs {

PixelFormat pixel_format_from_android_hal(uint32_t hal_format) noexcept {
    switch (hal_format) {
        case 0x11U: // HAL_PIXEL_FORMAT_YCrCb_420_SP
        case 0x23U: // AHARDWAREBUFFER_FORMAT_Y8Cb8Cr8_420 / YUV_420_888
        case 0x32315659U:
            return PixelFormat::NV12;
        case 0x14U: // HAL_PIXEL_FORMAT_YCbCr_422_I (YUYV)
            return PixelFormat::YUYV;
        case 0x02U: // AHARDWAREBUFFER_FORMAT_R8G8B8X8_UNORM
            return PixelFormat::RGBX8888;
        case 0x03U: // AHARDWAREBUFFER_FORMAT_R8G8B8_UNORM
            return PixelFormat::RGB888;
        case 0x01U: // AHARDWAREBUFFER_FORMAT_R8G8B8A8_UNORM
        default:
            return PixelFormat::RGBA8888;
    }
}

bool AaosEvsCameraAdapter::on_evs_frame(CameraId cam, void* ahardware_buffer, const EvsBufferInfo& info) noexcept {
    if (ahardware_buffer == nullptr) return false;
    uint32_t w = info.width;
    uint32_t h = info.height;
    uint32_t hal_fmt = info.android_hal_format;
#if defined(__ANDROID__)
    AHardwareBuffer_Desc desc{};
    AHardwareBuffer_describe(static_cast<const AHardwareBuffer*>(ahardware_buffer), &desc);
    if (desc.width > 0U && desc.height > 0U) {
        w = desc.width;
        h = desc.height;
        hal_fmt = desc.format;
    }
#endif
    return CameraBufferHub::instance().push_hardware_buffer(
        cam,
        ahardware_buffer,
        w,
        h,
        pixel_format_from_android_hal(hal_fmt),
        info.timestamp_ns
    );
}

void AaosEvsCameraAdapter::on_evs_stream_event(CameraId cam, bool stream_stopped, const char* reason) {
    CameraBufferHub::instance().set_camera_fault(
        cam,
        stream_stopped,
        stream_stopped ? (reason != nullptr ? reason : "AAOS EVS camera stream interrupted") : ""
    );
}

} // namespace svs

extern "C" {

int svs_evs_push_hardware_buffer(
    int cam_id,
    void* ahardware_buffer,
    uint32_t width,
    uint32_t height,
    uint32_t hal_format,
    uint64_t timestamp_ns
) {
    if (cam_id < 0 || cam_id >= 4) return 0;
    svs::EvsBufferInfo info{};
    info.width = width;
    info.height = height;
    info.stride = width;
    info.android_hal_format = hal_format;
    info.timestamp_ns = timestamp_ns;
    return svs::AaosEvsCameraAdapter::on_evs_frame(static_cast<svs::CameraId>(cam_id), ahardware_buffer, info) ? 1 : 0;
}

} // extern "C"
