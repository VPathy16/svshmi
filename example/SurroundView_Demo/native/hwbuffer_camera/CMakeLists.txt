cmake_minimum_required(VERSION 3.16)
project(SurroundView_Demo_hwbuffer LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

if(UNIX AND NOT ANDROID)
    find_package(Threads REQUIRED)
endif()

# 1. Standalone C++17 HardwareBuffer + V4L2 DMA-BUF + SocketCAN + AAOS EVS Core Library.
add_library(svs_hwbuffer_core SHARED
    src/camera_buffer_hub.cpp
    src/v4l2_dmabuf_capture.cpp
    src/socketcan_bridge.cpp
    src/aaos_evs_adapter.cpp
)
target_include_directories(svs_hwbuffer_core PUBLIC
    ${CMAKE_CURRENT_SOURCE_DIR}/include
)
target_compile_definitions(svs_hwbuffer_core PRIVATE SVS_HWBUFFER_EXPORTS)
if(MSVC)
    target_compile_options(svs_hwbuffer_core PRIVATE /W4)
else()
    target_compile_options(svs_hwbuffer_core PRIVATE -Wall -Wextra -Werror)
endif()

if(ANDROID)
    target_link_libraries(svs_hwbuffer_core PRIVATE android log)
elseif(UNIX)
    target_link_libraries(svs_hwbuffer_core PUBLIC Threads::Threads)
endif()

# Standalone C++ caller verification executable
add_executable(svs_cpp_caller_demo examples/sample_cpp_caller.cpp)
target_link_libraries(svs_cpp_caller_demo PRIVATE svs_hwbuffer_core)

# Target SoC V4L2 (/dev/video0..3 DMA-BUF) + SocketCAN (can0) bring-up daemon
add_executable(svs_target_bringup_daemon examples/svs_target_bringup_daemon.cpp)
target_link_libraries(svs_target_bringup_daemon PRIVATE svs_hwbuffer_core)
if(MSVC)
    target_compile_options(svs_target_bringup_daemon PRIVATE /W4)
else()
    target_compile_options(svs_target_bringup_daemon PRIVATE -Wall -Wextra -Werror)
endif()

# Automated C++17 multi-threaded & zero-FD-leak unit test suite (ctest)
enable_testing()
add_executable(svs_hwbuffer_tests tests/test_camera_buffer_hub.cpp)
target_link_libraries(svs_hwbuffer_tests PRIVATE svs_hwbuffer_core)
if(MSVC)
    target_compile_options(svs_hwbuffer_tests PRIVATE /W4)
else()
    target_compile_options(svs_hwbuffer_tests PRIVATE -Wall -Wextra -Werror)
endif()
add_test(NAME svs_hwbuffer_tests COMMAND svs_hwbuffer_tests)

# 2. Optional Godot 4 GDExtension target (pass -DGODOT_CPP_DIR=/path/to/godot-cpp).
set(GODOT_CPP_DIR "" CACHE PATH "Path to godot-cpp checkout matching Godot 4.8")
if(GODOT_CPP_DIR AND EXISTS "${GODOT_CPP_DIR}/CMakeLists.txt")
    add_subdirectory("${GODOT_CPP_DIR}" godot-cpp EXCLUDE_FROM_ALL)
    add_library(svs_hwbuffer_gdext SHARED
        src/hwbuffer_camera_server.cpp
        src/register_types.cpp
    )
    target_link_libraries(svs_hwbuffer_gdext PRIVATE svs_hwbuffer_core godot::cpp)
    if(UNIX)
        target_link_libraries(svs_hwbuffer_gdext PRIVATE ${CMAKE_DL_LIBS})
    endif()
    set_target_properties(svs_hwbuffer_gdext PROPERTIES
        LIBRARY_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/bin"
        RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/bin"
    )
    add_custom_command(TARGET svs_hwbuffer_gdext POST_BUILD
        COMMAND ${CMAKE_COMMAND} -E rm -f "${CMAKE_CURRENT_SOURCE_DIR}/.gdignore"
        COMMENT "Enabling svs_hwbuffer.gdextension now that GDExtension shared library is built"
    )
endif()
