---
title: Platform Services
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Platform Services

Service start/stop, state and config, plus the runtime-environment config entry.

> This page pairs path-for-path with the [Python page](../../../python/usage/configuration/services.md); the content here covers the C++ SDK.

## Services

> Since 1.2.0-alpha.4 · All service handles expose `start()`, `stop()`, `restart()`, `status()` and `is_running()`. Dependency and interlock checks still apply.

To start dependencies too, use `start(true)`. After checking downstream impact, use `stop(true)` to stop dependents. Check the final result using the operation receipt.

| Service | Accessor | Config | What it does |
|---------|----------|--------|--------------|
| `host` | `robot.services().host()` | `HostdConfig` | Host diagnostics and staged motion settings |
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` | On-disk observability, plus `query_logs` / `query_metrics` / `query_metrics_page` / `get_store` |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` | Launches motion from `launch`. Default hardware is `MockComponents` |
| `xrt` | `robot.services().xrt()` | `XrtConfig` | On-demand headset receiver for onboard capture used by the VR skill |
| `inex` | `robot.services().inex()` | `InexConfig` | Monitor status and local settings |
| `media` | `robot.services().media()` | `MediaConfig` | Register sources and acquire or release video stream leases. |
| `mediamtx` | `robot.services().mediamtx()` | `MediamtxConfig` | Manage the media relay. Use the media handle for sources and stream leases. |
| `rmw_zenohd` | `robot.services().rmw_zenohd()` | `RmwZenohdConfig` | Manage the ROS 2 Zenoh router. Check dependent nodes before restarting it. |
| `time_sync` | `robot.services().time_sync()` | `TimeSyncConfig` | Inspect the clock domain, PTP lock, offset and uncertainty. |
| `vr_video` | `robot.services().vr_video()` | `VrVideoConfig` | Configure left and right camera topics, bind address and port for VR video. |
| Orbbec launch files | `robot.services().host().orbbec_launch_files()` | — | No separate camera service handle. See [Orbbec Camera Launch Files](../../reference/services/orbbec_sdk_ros2.md) |
| `ros2` | `robot.services().ros2()` | `Ros2Config` | ROS 2 graph access |
| `tf` | `robot.services().tf()` | `TfConfig` | Robot-side frames |
| `urdf` | `robot.services().urdf()` | `UrdfConfig` | Model manifests, ranged reads, and change stream |
| `kinematics` | `robot.services().kinematics()` | `KinematicsConfig` | Read-only FK/IK, limits, collision checks, and trajectory preview |

[`robot.services().inex()`](../../reference/services/inex.md) exposes monitoring status and local `runtime` settings. The scenario stores the startup policy. Submit settings separately while the workload is idle, motion and monitoring are stopped, and no configuration is pending.

## The shared handle

```cpp
auto& svc = robot.services().ros2();

svc.start();                          // changes the desired state only; does not wait
while (!svc.is_running()) {
    std::this_thread::sleep_for(std::chrono::milliseconds{200});
}
const auto st = svc.status();
svc.stop();
svc.restart();

const auto cfg = svc.get_config();
svc.set_config(cfg);
```

## Lifecycle semantics

| Operation | Behaviour |
|-----------|-----------|
| `start()` | Launches the process; a successful return does not mean ready |
| `stop()` | Drains hard dependencies then stops; a timeout returns `kServiceDrainTimeout` and the process keeps running |
| `restart()` | Waits for the old process to exit, then launches; `SIGKILL` after 1 second |
| `status()` | Reads `fabot::client::ServiceState` |

:::warning A timeout does not mean stopped
When `stop()` times out with `kServiceDrainTimeout` the process is still running and the manager reverts the desired state to `Running`. Do not treat that as stopped.
:::

## Host, frames, and model

`robot.services().host()` covers diagnostics, a camera shared-memory probe, and staged motion settings. Methods are in [host](../../reference/services/host.md).

`robot.services().xrt()` starts and stops the headset receiver on demand for onboard capture used by the VR skill. The handle only offers process control, status, and the `capture` config. Capture overview and diagnostics live on the VR skill: `get_capture_status()` and `get_capture_diagnostics()`. See [xrt](../../reference/services/xrt.md) and [VR teleop](../../reference/skills/vr_teleop.md).

`robot.services().tf()` is the robot-side frame service: `get_tree`, `lookup_transform`, `set_frame`, `remove_frame`, `set_tool`, `apply_calibration`, and `dynamic_stream`. The client also has `robot.frames()`. See [tf](../../reference/services/tf.md) and [Frames](../../reference/frames.md).

`robot.services().urdf()` exposes `get_manifest()` / `query_manifest()`, `read_resource()`, and `model_changed()`. For whole-model loading, caching, and joint mapping, use `robot.urdf().info()`, `load()`, and `robot.events().model_changed` — see [urdf](../../reference/services/urdf.md).

`robot.kinematics()` (equivalent to `robot.services().kinematics()`) provides read-only `compute_fk`, `compute_ik`, `get_motion_limits`, `check_collision`, and `validate_trajectory` without acquiring control locks — see [kinematics](../../reference/services/kinematics.md).

Log history, metric history, and the storage snapshot live on the collector: `query_logs()`, `query_metrics()`, `query_metrics_page()`, and `get_store()`. See [ObsCollector](../../reference/services/obs_collector.md).

## Runtime environments

The environment entry only reads and writes config; it never controls a process:

```cpp
auto& env = robot.environments().ros2();
auto cfg = env.get_config();
env.set_config(cfg);                  // affects the next launch
```

## See also

- [Skills, Services and Typed Configuration](../../reference/services/index.md)
- [ROS 2 Service](../../reference/services/ros2.md): graph access and business methods
- [ObsCollector](../../reference/services/obs_collector.md): on-disk data, `query_logs`, `query_metrics`, `query_metrics_page`, and `get_store`
- [Host service](../../reference/services/host.md)
- [Headset receiver](../../reference/services/xrt.md)
- [Frame service](../../reference/services/tf.md)
- [Model resources](../../reference/services/urdf.md)

