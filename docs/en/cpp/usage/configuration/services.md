---
title: Platform Services
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Platform Services

Service start/stop, state and config, plus the runtime-environment config entry.

> This page pairs path-for-path with the [Python page](../../../python/usage/configuration/services.md); the content here covers the C++ SDK.

## The four services

| Service | Accessor | Config |
|---------|----------|--------|
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` |
| `orbbec_sdk_ros2` | `robot.services().orbbec_sdk_ros2()` | `OrbbecSdkRos2Config` |
| `ros2` | `robot.services().ros2()` | `Ros2Config` |

## The shared handle

```cpp
auto& svc = robot.services().ros2();

svc.start();                          // changes the desired state only; does not wait
while (!svc.is_running()) {
    std::this_thread::sleep_for(std::chrono::milliseconds{200});
}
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

:::warning A timeout does not mean stopped
When `stop()` times out with `kServiceDrainTimeout` the process is still running and the manager reverts the desired state to `Running`. Do not treat that as stopped.
:::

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
- [ObsCollector](../../reference/services/obs_collector.md): on-disk state

## See also


