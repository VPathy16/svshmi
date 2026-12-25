#include "svs_socketcan_bridge.h"

#include <atomic>
#include <cstring>
#include <mutex>
#include <thread>

#if defined(__linux__)
  #include <cerrno>
  #include <linux/can.h>
  #include <linux/can/raw.h>
  #include <net/if.h>
  #include <poll.h>
  #include <sys/ioctl.h>
  #include <sys/socket.h>
  #include <unistd.h>
#endif

namespace svs {

uint64_t extract_intel_unsigned(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept {
    if (data == nullptr || bit_len == 0U || bit_len > 64U) return 0ULL;
    const uint16_t total_bits = static_cast<uint16_t>(dlc) * 8U;
    if (start_bit + bit_len > total_bits) return 0ULL;
    uint64_t out = 0ULL;
    for (uint8_t i = 0U; i < bit_len; ++i) {
        const uint16_t bit_idx = start_bit + i;
        const uint8_t byte_val = data[bit_idx >> 3U];
        const uint64_t bit = (static_cast<uint64_t>(byte_val) >> (bit_idx & 7U)) & 1ULL;
        out |= (bit << i);
    }
    return out;
}

int64_t extract_intel_signed(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept {
    if (bit_len == 0U || bit_len > 64U) return 0LL;
    const uint64_t raw = extract_intel_unsigned(data, dlc, start_bit, bit_len);
    if (bit_len == 64U) return static_cast<int64_t>(raw);
    const uint64_t sign_bit = 1ULL << (bit_len - 1U);
    if ((raw & sign_bit) != 0ULL) {
        const uint64_t mask = (~0ULL) << bit_len;
        return static_cast<int64_t>(raw | mask);
    }
    return static_cast<int64_t>(raw);
}

uint64_t extract_motorola_unsigned(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept {
    if (data == nullptr || bit_len == 0U || bit_len > 64U) return 0ULL;
    const uint16_t total_bits = static_cast<uint16_t>(dlc) * 8U;
    uint64_t out = 0ULL;
    uint16_t byte_idx = start_bit >> 3U;
    int bit_in_byte = static_cast<int>(start_bit & 7U);
    for (uint8_t i = 0U; i < bit_len; ++i) {
        if (byte_idx * 8U >= total_bits) return 0ULL;
        const uint64_t bit = (static_cast<uint64_t>(data[byte_idx]) >> static_cast<uint8_t>(bit_in_byte)) & 1ULL;
        out = (out << 1U) | bit;
        --bit_in_byte;
        if (bit_in_byte < 0) {
            bit_in_byte = 7;
            ++byte_idx;
        }
    }
    return out;
}

int64_t extract_motorola_signed(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept {
    if (bit_len == 0U || bit_len > 64U) return 0LL;
    const uint64_t raw = extract_motorola_unsigned(data, dlc, start_bit, bit_len);
    if (bit_len == 64U) return static_cast<int64_t>(raw);
    const uint64_t sign_bit = 1ULL << (bit_len - 1U);
    if ((raw & sign_bit) != 0ULL) {
        const uint64_t mask = (~0ULL) << bit_len;
        return static_cast<int64_t>(raw | mask);
    }
    return static_cast<int64_t>(raw);
}

bool decode_can_frame(
    uint32_t can_id,
    const uint8_t* payload,
    uint8_t dlc,
    const SocketCanDbcProfile& dbc,
    VehicleTelemetryState& state
) noexcept {
    if (payload == nullptr || dlc == 0U) return false;
    const uint32_t std_id = can_id & 0x1FFFFFFFU;

    if (std_id == dbc.steering_can_id && dlc >= 2U) {
        const int64_t raw_steer = extract_intel_signed(payload, dlc, 0U, 16U);
        float deg = static_cast<float>(raw_steer) * 0.1f;
        if (deg < -540.0f) deg = -540.0f;
        if (deg > 540.0f) deg = 540.0f;
        state.steer_deg = deg;
        return true;
    }
    if (std_id == dbc.powertrain_can_id && dlc >= 3U) {
        const uint64_t raw_spd = extract_intel_unsigned(payload, dlc, 0U, 16U);
        const uint64_t raw_gear = extract_intel_unsigned(payload, dlc, 16U, 4U);
        state.speed_kmh = static_cast<float>(raw_spd) * 0.01f;
        switch (raw_gear) {
            case 1U: state.gear_char = 'R'; break;
            case 2U: state.gear_char = 'N'; break;
            case 3U: state.gear_char = 'D'; break;
            default: state.gear_char = 'P'; break;
        }
        return true;
    }
    if (std_id == dbc.body_can_id && dlc >= 1U) {
        const uint64_t raw_turn = extract_intel_unsigned(payload, dlc, 0U, 2U);
        state.turn = raw_turn == 1U ? "L" : (raw_turn == 2U ? "R" : "OFF");
        state.has_doors = true;
        for (uint8_t d = 0U; d < 4U; ++d) {
            state.doors_open[d] = extract_intel_unsigned(payload, dlc, static_cast<uint16_t>(2U + d), 1U) != 0ULL;
        }
        return true;
    }
    if (std_id == dbc.uss_front_can_id && dlc >= 6U) {
        state.has_ultrasonic = true;
        for (size_t i = 0U; i < 6U; ++i) {
            state.ultrasonic_m[i] = static_cast<float>(payload[i]) * 0.02f;
        }
        return true;
    }
    if (std_id == dbc.uss_rear_can_id && dlc >= 6U) {
        state.has_ultrasonic = true;
        for (size_t i = 0U; i < 6U; ++i) {
            state.ultrasonic_m[6U + i] = static_cast<float>(payload[i]) * 0.02f;
        }
        return true;
    }
    return false;
}

struct SocketCanBridge::Impl {
    int sock = -1;
    std::atomic<bool> running{false};
    std::atomic<uint64_t> decoded{0ULL};
    mutable std::mutex err_mutex;
    std::string error;
    std::thread worker;

    void set_error(const std::string& msg) {
        std::lock_guard<std::mutex> lock(err_mutex);
        error = msg;
    }
};

SocketCanBridge::SocketCanBridge() : _impl(std::make_unique<Impl>()) {}

SocketCanBridge::~SocketCanBridge() {
    stop();
}

bool SocketCanBridge::start(const std::string& ifname, uint16_t udp_port, const SocketCanDbcProfile& dbc) {
    stop();
#if defined(__linux__)
    const int s = ::socket(PF_CAN, SOCK_RAW | SOCK_CLOEXEC, CAN_RAW);
    if (s < 0) {
        _impl->set_error(std::string("socket(PF_CAN) failed: ") + std::strerror(errno));
        return false;
    }
    ifreq ifr{};
    std::snprintf(ifr.ifr_name, IFNAMSIZ, "%s", ifname.c_str());
    if (::ioctl(s, SIOCGIFINDEX, &ifr) < 0) {
        _impl->set_error(std::string("SIOCGIFINDEX(") + ifname + ") failed: " + std::strerror(errno));
        ::close(s);
        return false;
    }
    sockaddr_can addr{};
    addr.can_family = AF_CAN;
    addr.can_ifindex = ifr.ifr_ifindex;
    if (::bind(s, reinterpret_cast<const sockaddr*>(&addr), sizeof(addr)) < 0) {
        _impl->set_error(std::string("bind(AF_CAN) failed: ") + std::strerror(errno));
        ::close(s);
        return false;
    }

    _impl->sock = s;
    _impl->running.store(true, std::memory_order_release);
    _impl->worker = std::thread([this, udp_port, dbc]() {
        VehicleBusUdpPublisher pub(udp_port);
        (void)pub.open_socket();
        VehicleTelemetryState state;
        while (_impl->running.load(std::memory_order_acquire)) {
            pollfd pfd{};
            pfd.fd = _impl->sock;
            pfd.events = POLLIN;
            if (::poll(&pfd, 1, 100) <= 0) continue;

            can_frame frame{};
            const auto nbytes = ::read(_impl->sock, &frame, sizeof(frame));
            if (nbytes < static_cast<ssize_t>(sizeof(can_frame))) continue;
            if (decode_can_frame(frame.can_id, frame.data, frame.can_dlc, dbc, state)) {
                _impl->decoded.fetch_add(1ULL, std::memory_order_relaxed);
                (void)pub.publish_telemetry(state);
            }
        }
    });
    return true;
#else
    (void)ifname;
    (void)udp_port;
    (void)dbc;
    _impl->set_error("SocketCAN supported on Linux targets only");
    return false;
#endif
}

void SocketCanBridge::stop() {
    if (_impl->running.exchange(false, std::memory_order_acq_rel)) {
        if (_impl->worker.joinable()) {
            _impl->worker.join();
        }
    }
#if defined(__linux__)
    if (_impl->sock >= 0) {
        ::close(_impl->sock);
        _impl->sock = -1;
    }
#endif
}

bool SocketCanBridge::is_running() const noexcept {
    return _impl->running.load(std::memory_order_acquire);
}

uint64_t SocketCanBridge::frames_decoded() const noexcept {
    return _impl->decoded.load(std::memory_order_relaxed);
}

std::string SocketCanBridge::last_error() const {
    std::lock_guard<std::mutex> lock(_impl->err_mutex);
    return _impl->error;
}

} // namespace svs
