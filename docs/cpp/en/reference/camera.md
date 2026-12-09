---
title: Camera
status: draft
description: C++ camera interface: session open/close, capture, calibration, imaging control and twelve data channels.
owner: fabot-core
updated: 2026-12-09
---

# Camera

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/camera.md) of the same name.

Camera has the most slots of any capability: `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera`, each an independent instance.

| Item | Value |
|------|-------|
| Slot accessors | `robot.head_camera()` / `robot.chest_camera()` / `robot.waist_camera()` / `robot.left_wrist_camera()` / `robot.right_wrist_camera()` |
| Header | `<fabot/capabilities/camera/camera_proxy.hpp>` |

Camera has no motion operations — just commands and twelve channels. Shared members are in [Reference Overview](./index.md).

## Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_info` | Command | 1000 ms | Device info `DeviceInfo` |
| `get_state` | Command | 1000 ms | Session state `SessionState` |
| `open` | Command | 5000 ms | Open a session with the given profiles |
| `close` | Command | 3000 ms | Close the session |
| `capture` | Command | 10000 ms | Capture one frame set `FrameSet` |
| `get_calibration` | Command | 1000 ms | Calibration `CameraCalibration` |
| `get_imaging` | Command | 1000 ms | Imaging control state `ImagingState` |
| `set_imaging` | Command | 2000 ms | Set colour / depth / auto-exposure strategy |
| `perf_frame_shm` | Command | 1000 ms | Time the shared-memory frame path with a synthetic frame |
| `get_intrinsics` | Command | 1000 ms | Alias of `get_calibration` |
| `frameset` | Channel | — | Frame set, `FrameSet` |
| `color` | Channel | — | Colour image |
| `depth` | Channel | — | Depth image |
| `registered_depth` | Channel | — | Registered depth image |
| `infrared` | Channel | — | Infrared image |
| `infrared_left` | Channel | — | Left infrared |
| `infrared_right` | Channel | — | Right infrared |
| `confidence` | Channel | — | Confidence image |
| `points` | Channel | — | Point cloud |
| `imu` | Channel | — | IMU samples |
| `rtsp` | Channel | — | RTSP stream |
| `webrtc` | Channel | — | WebRTC stream |

Channel classes: `FramesetChannel`, `ColorChannel`, `DepthChannel`, `RegisteredDepthChannel`, `InfraredChannel`, `InfraredLeftChannel`, `InfraredRightChannel`, `ConfidenceChannel`, `PointsChannel`, `ImuChannel`, `RtspChannel`, `WebrtcChannel`.

## Opening a session

```cpp
robot.head_camera().open(profiles);          // profiles is a list of StreamProfile
```

The full signature also takes `enable_stream_sync` (default true), `registration_mode` (default `NONE`) and `enable_imu` (default false), with the timeout last. All but the profile list have defaults, so passing just the list works.

Close with `close()`; do it before leaving the scope so the device is released.

## Capturing a frame

```cpp
const auto frame = robot.head_camera().capture(streams);
```

`capture` takes, in order: the stream list, `wait_for_fresh` (default true), `max_age_ms` (default 500), `timeout_ms` (default 8000), `transport_hint` (default `AUTO`), `client_boot_id` (default empty), and finally the command timeout (default 10000 ms).

It returns a `FrameSet` you can read per stream. Keep `wait_for_fresh = true` when you need a genuinely new frame; otherwise you may get an older buffered one.

## Imaging control

```cpp
const auto state = robot.head_camera().set_imaging(color_control, depth_control);
```

`set_imaging` takes colour control, depth control and an auto-exposure strategy, returning the applied `ImagingState`. Read `get_imaging()` and modify it rather than constructing from scratch — unset fields fall back to defaults.

## Twelve channels

Channel QoS defaults to `Latest`: camera frames are high-frequency, and dropping old frames for a slow consumer is expected.

```cpp
auto channel = robot.head_camera().color();
auto sub = channel.on_frame([&](./fabot::camera::ColorChannelEvent event) {
    if (auto* frame = std::get_if<fabot::camera::ColorChannelFrame>(&event)) {
        // frame->payload is the image
    }
});
```

The `frameset` channel yields several images from one instant together, which suits anything that needs alignment; a single-stream channel is better when you only care about one image and want to save bandwidth.

:::note Prefer shared memory when developing on the robot
`perf_frame_shm()` quantifies the shared-memory path. On the same host frames travel through shared memory; across hosts they go over the network — orders of magnitude apart. Measure with `perf_frame_shm` locally first, then look at the remote numbers.
:::

## See also

- [Events and Data Channels](../../python/usage/data/events-channels.md): the conceptual view of channels
- [Core Types](../usage/basics/commands-operations.md): Channel subscription lifetime and QoS
- [Differences from Python](../usage/testing/migration.md): `get_intrinsics` is an alias of `get_calibration`

## See also

- [C++ API Reference Overview](./index.md)
