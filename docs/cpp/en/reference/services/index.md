---
title: Platform Services Overview
status: draft
description: C++ platform services reference overview — robot.services() handles and process lifecycle, robot.strategies() policies, and robot.environments() runtime settings.
owner: fabot-core
updated: 2026-12-31
---

# Platform Services Overview

Beyond slot capabilities and skills (see [Skills Overview](../skills/index.md)), `Robot` exposes three platform entry groups. All calls are synchronous and throw `fabot::client::SdkError` (a `std::runtime_error` subclass) on failure. Whole-robot typed configuration `robot.configuration()` (`RobotConfig` / `SlotBinding`) lives in [Robot Configuration (Configuration)](../configuration.md).

| Entry | Count | Access | Header |
|-------|-------|--------|--------|
| Platform services | 8 | `robot.services().<name>()` | `<fabot/services.hpp>` |
| Strategies | 1 | `robot.strategies().<name>()` | `<fabot/strategies.hpp>` |
| Environments | 1 | `robot.environments().<name>()` | `<fabot/environments.hpp>` |

## Platform services

> Since 1.2.0-alpha.4 · All service handles expose `start()`, `stop()`, `restart()`, `status()` and `is_running()`. Dependency and interlock checks still apply.

To start dependencies too, use `start(true)`. After checking downstream impact, use `stop(true)` to stop dependents. Check the final result using the operation receipt.

| Service | Accessor | Config type | What it does | Chapter |
|---------|----------|-------------|--------------|---------|
| `host` | `robot.services().host()` | `HostdConfig` | Host diagnostics and staged motion settings. No config domains | [host.md](./host.md) |
| `ros2` | `robot.services().ros2()` | `Ros2Config` | ROS 2 graph access | [ros2.md](./ros2.md) |
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` | On-disk observability, plus `query_logs` / `get_store` | [obs_collector.md](./obs_collector.md) |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` | Launches motion from `launch`. Default hardware is `MockComponents` | [ocs2.md](./ocs2.md) |
| `xrt` | `robot.services().xrt()` | `XrtConfig` | On-demand headset receiver for onboard capture used by the VR skill | [xrt.md](./xrt.md) |
| `inex` | `robot.services().inex()` | `InexConfig` | Monitor status and local settings | [inex.md](./inex.md) |
| `media` | `robot.services().media()` | `MediaConfig` | Register sources and acquire or release video stream leases. | [media.md](./media.md) |
| `mediamtx` | `robot.services().mediamtx()` | `MediamtxConfig` | Manage the media relay. Use the media handle for sources and stream leases. | [mediamtx.md](./mediamtx.md) |
| `rmw_zenohd` | `robot.services().rmw_zenohd()` | `RmwZenohdConfig` | Manage the ROS 2 Zenoh router. Check dependent nodes before restarting it. | [rmw_zenohd.md](./rmw_zenohd.md) |
| `time_sync` | `robot.services().time_sync()` | `TimeSyncConfig` | Inspect the clock domain, PTP lock, offset and uncertainty. | [time_sync.md](./time_sync.md) |
| `vr_video` | `robot.services().vr_video()` | `VrVideoConfig` | Configure left and right camera topics, bind address and port for VR video. | [vr_video.md](./vr_video.md) |
| `tf` | `robot.services().tf()` | `TfConfig` | Robot-side frames | [tf.md](./tf.md) |
| `urdf` | `robot.services().urdf()` | `UrdfConfig` | Model manifests, ranged reads, and change stream | [urdf.md](./urdf.md) |
| `kinematics` | `robot.services().kinematics()` | `KinematicsConfig` | Read-only FK/IK, motion limits, collision checks, and trajectory preview | [kinematics.md](./kinematics.md) |

[`robot.services().inex()`](./inex.md) exposes monitoring status and local `runtime` settings. The scenario stores the startup policy. Submit settings separately while the workload is idle, motion and monitoring are stopped, and no configuration is pending.

Shared service methods

| Method | Meaning |
|--------|---------|
| `start()` | Launch the process; **does not wait for readiness** |
| `stop()` | Drain hard dependencies, then stop the process |
| `restart()` | Wait for the old process to exit, then launch |
| `status()` | `fabot::client::ServiceState` |
| `is_running()` | Whether it runs |
| `get_config()` / `set_config(cfg)` | Typed config read/write. `set_config` returns `void` |
| `edit_config(change)` | Mutate the config in a callback, then write it back |

```cpp
auto& ros2 = robot.services().ros2();
if (!ros2.is_running()) {
    ros2.start();                  // the process may not be ready when this returns
}
const auto cfg = ros2.get_config();
std::cout << cfg.node.node_name << '\n';
```

:::warning start only changes the desired state
A successful `start()` means the desired state changed and the process was launched — not that it is ready. Poll `status()`, or let the service's own business calls block naturally.

`stop()` / `restart()` first drain consumers still Active / Draining on hard dependencies, which can exceed the default `CallOptions` timeout. On timeout they return `kServiceDrainTimeout` and the process keeps running; do not treat that as stopped.
:::

`host`, `obs_collector`, `ros2`, and `xrt` derive from their proxies. `host`, `obs_collector`, and `ros2` also have business methods. `xrt` has no business commands; capture status is queried on the VR skill. `ocs2` does not derive from a proxy.

## Strategies

| Strategy | Accessor | Config type |
|----------|----------|-------------|
| `recovery_strategy` | `robot.strategies().recovery_strategy()` | `fabot::strategies::recovery_strategy::RecoveryStrategyConfig` |

```cpp
auto& recovery = robot.strategies().recovery_strategy();
const auto cfg = recovery.get_config();
```

`RecoveryStrategy` derives from `fabot::fabot_recovery_strategy::FabotRecoveryStrategyProxy`. The only config domain is `recovery`. The main entry is `get_config()` / `set_config()` / `edit_config()`. `set_config` returns `void`.

| Member | Type | Default | Description |
|--------|------|---------|-------------|
| `recovery.waist_power.mode` | `RecoveryWaistPowerMode` | `Auto` | `Auto` / `Can` / `Skip` |
| `recovery.waist_power.interface` | `string` | `""` | CAN interface. Empty means auto-detect |
| `recovery.waist_power.probe_kind` | `RecoveryWaistPowerProbeKind` | `ReadSdo` | `ReadSdo` / `Passive` |
| `recovery.waist_power.node_ids` | `vector<double>` | `1.0, 2.0` | CANopen node ids checked for waist power |
| `recovery.waist_power.timeout_ms` | `int64_t` | `10000` | How long to wait for power ready, milliseconds |
| `recovery.waist_power.settle_ms` | `int64_t` | `200` | Settle time after power is ready, milliseconds |
| `recovery.ocs2.service_id` | `string` | `fabot_ocs2` | Motion service id to restore |
| `recovery.ocs2.restore_on_release` | `bool` | `true` | Restore motion after e-stop release and power readiness. A hardware stop permits one managed service restart if joint feedback stays stale |
| `recovery.ocs2.ready_timeout_ms` | `int64_t` | `15000` | How long to wait for that service to become ready |
| `recovery.hardware_estop.enabled` | `bool` | `true` | Sync chassis hardware e-stop into the platform latch |
| `recovery.hardware_estop.chassis_slot` | `string` | `chassis` | Chassis slot that publishes the hardware e-stop |
| `recovery.hardware_estop.source_id` | `string` | `fabot_recovery_strategy.hardware_estop` | Source recorded on the latch. Clear withdraws only this source |
| `recovery.hold_slots` | `vector<string>` | `body`, `left_arm`, `right_arm`, `arms`, `head`, `motion` | Slots kept inhibited until recovery is ready |

## Environments

Config read/write only; no process control.

| Environment | Accessor | Config type |
|-------------|----------|-------------|
| `ros2` | `robot.environments().ros2()` | `fabot::environments::ros2::Ros2EnvironmentConfig` |

```cpp
auto& env = robot.environments().ros2();
auto cfg = env.get_config();
// cfg's only domain is communication (CommunicationConfig)
env.set_config(cfg);              // affects the next ROS 2 process launch
```

`Ros2EnvironmentConfig` declares one config domain, `communication`; `Ros2Config` (the service side) declares `node` (`NodeConfig`). Take field shapes from the generated header.

## See Also

- [Robot Entry](../robot.md): where these entries sit on `Robot`
- [Robot Configuration (Configuration)](../configuration.md): `robot.configuration()`, `RobotConfig`, and `SlotBinding`
- [Skills Overview](../skills/index.md): the six higher-level skill proxies and their configs
- [Core Types](../../usage/basics/commands-operations.md): `Result` and synchronous call semantics
- [Differences from Python](../../usage/testing/migration.md): skill projection and config entry differences
- [Configuration Management](../../examples/configuration.md): the conceptual config model
- [Platform Services](../../usage/configuration/services.md): service lifecycle semantics
