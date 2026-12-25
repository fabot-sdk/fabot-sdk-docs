---
title: Platform Services
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Platform Services

Service start/stop, state and config, plus the runtime-environment config entry.

> This page pairs path-for-path with the [Python page](../../../python/usage/configuration/services.md); the content here covers the C++ SDK.

## Services

`host`, `obs_collector`, `ocs2`, `ros2`, and `xrt` can be started and stopped. `tf` and `urdf` have no process control. The standalone Orbbec camera service handle is gone.

| Service | Accessor | Config | What it does |
|---------|----------|--------|--------------|
| `host` | `robot.services().host()` | `HostdConfig` | Host diagnostics and staged motion settings |
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` | On-disk observability, plus `query_logs` / `query_metrics` / `query_metrics_page` / `get_store` |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` | Launches motion from `launch`. Default hardware is `MockComponents` |
| `xrt` | `robot.services().xrt()` | `XrtConfig` | On-demand headset receiver for onboard capture used by the VR skill |
| Orbbec launch files | `robot.services().host().orbbec_launch_files()` | — | No separate camera service handle. See [Orbbec Camera Launch Files](../../reference/services/orbbec_sdk_ros2.md) |
| `ros2` | `robot.services().ros2()` | `Ros2Config` | ROS 2 graph access |
| `tf` | `robot.services().tf()` | — | Robot-side frames. No start/stop |
| `urdf` | `robot.services().urdf()` | — | Model manifest and ranged reads. No start/stop |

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

`robot.services().urdf()` reads the manifest with `get_manifest()` and a byte range with `read_resource()`. The whole model is `robot.urdf().load()`. See [urdf](../../reference/services/urdf.md).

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

