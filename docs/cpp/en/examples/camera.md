---
title: Camera Example
status: draft
owner: fabot-core
updated: 2026-12-17
---

# Camera Example

Open a session, capture a frame, read calibration and control imaging through the five `robot.<*_camera>()` entries.

> This page pairs with the [Python example](../../python/reference/camera.md). The full API table is in [Camera Example](../reference/camera.md).

## Open a session and capture a frame

```cpp
auto cam = robot.head_camera();

std::vector<std::unique_ptr<fabot::camera::StreamProfile>> profiles;
// Build profiles as needed; empty means device defaults
const auto session = cam.open(std::move(profiles));
std::cout << "session open\n";

const auto frame = cam.capture({fabot::camera::StreamKind::COLOR});
```

## Grab one JPEG

```cpp
const auto jpeg = cam.capture_compressed();
std::cout << jpeg.width << 'x' << jpeg.height
          << " bytes=" << jpeg.data.size() << '\n';
```

## Read calibration

```cpp
const auto calibration = cam.get_calibration();
// calibration is a CameraCalibration; get_intrinsics is an alias of the same call
```

## Imaging control

```cpp
const auto imaging = cam.get_imaging();
const auto applied = cam.set_imaging(
    imaging.color, imaging.depth, fabot::camera::AutoExposureStrategy::AUTO);
```

Read then modify: unset fields fall back to defaults.

## Subscribe to the colour stream

```cpp
auto channel = cam.color();          // Latest by default; dropping old frames is expected
auto sub = channel.on_frame([](fabot::camera::ColorChannelEvent event) {
    if (auto* frame = std::get_if<fabot::camera::ColorChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## Clean up

```cpp
cam.close();
```

:::note Prefer shared memory on the same host
`perf_frame_shm()` quantifies the shared-memory frame path. Same-host and cross-host numbers differ by orders of magnitude — measure locally first.
:::

## See also

- [Camera](../reference/camera.md): the fifteen channels
- [Events and Data Channels](../usage/data/events-channels.md): QoS and subscription lifetime
