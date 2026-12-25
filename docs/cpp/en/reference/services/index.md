---
title: Skills, Services and Typed Configuration
status: draft
description: The C++ SDK's non-slot entries — robot.skills() proxies, robot.strategies(), robot.services() handles with start/stop, robot.environments(), and TypedConfiguration, RobotConfig and SlotBinding for typed config read-modify-write.
owner: fabot-core
updated: 2026-12-24
---

# Skills, Services and Typed Configuration

Beyond slot capabilities, `Robot` exposes four non-slot entry groups plus a typed configuration surface. All are synchronous and throw `std::runtime_error` on failure.

| Entry | Count | Access | Header |
|-------|-------|--------|--------|
| Skills | 2 | `robot.skills().<name>()` | `<fabot/skills.hpp>` |
| Strategies | 1 | `robot.strategies().<name>()` | `<fabot/strategies.hpp>` |
| Services | 8 | `robot.services().<name>()` | `<fabot/services.hpp>` |
| Environments | 1 | `robot.environments().<name>()` | `<fabot/environments.hpp>` |
| Robot config | — | `robot.configuration()` | `<fabot/robot_config.hpp>` |

## Skills

A skill is a high-level semantic unit composed from several capabilities. In C++ each skill is a class deriving from the matching capability proxy, so it carries both the capability methods and its own config access.

| Skill | Accessor | Config type |
|-------|----------|-------------|
| `camera_sync` | `robot.skills().camera_sync()` | `fabot::skills::camera_sync::CameraSyncConfig` |
| `voice_aiui` | `robot.skills().voice_aiui()` | `fabot::skills::voice_aiui::VoiceAiuiConfig` |

```cpp
auto& sync = robot.skills().camera_sync();
const auto config = sync.get_config();     // read the current config
sync.set_config(config);                   // write the whole document back
```

`CameraSync` derives from `fabot::fabot_camera_sync::FabotCameraSyncProxy`, and `VoiceAiui` from `fabot::fabot_voice_aiui::FabotVoiceAiuiProxy`, so capability methods are available directly on the returned reference.

:::note C++ returns wire types
The Python product layer hydrates a skill's `client_projection` into friendly shapes; C++ returns the wire types directly (for example `SyncedFrameSetWire`). Take field names from the generated header.
:::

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
| `recovery.ocs2.restore_on_release` | `bool` | `true` | After e-stop release and waist power ready, restart a crashed motion service |
| `recovery.ocs2.ready_timeout_ms` | `int64_t` | `15000` | How long to wait for that service to become ready |
| `recovery.hardware_estop.enabled` | `bool` | `true` | Sync chassis hardware e-stop into the platform latch |
| `recovery.hardware_estop.chassis_slot` | `string` | `chassis` | Chassis slot that publishes the hardware e-stop |
| `recovery.hardware_estop.source_id` | `string` | `fabot_recovery_strategy.hardware_estop` | Source recorded on the latch. Clear withdraws only this source |
| `recovery.hold_slots` | `vector<string>` | `body`, `left_arm`, `right_arm`, `arms`, `head`, `motion` | Slots kept inhibited until recovery is ready |

## Platform services

Services are long-running processes on the robot. `host`, `obs_collector`, `ocs2`, `ros2`, and `xrt` can be started and stopped. `tf` and `urdf` only have business methods. The standalone Orbbec camera service handle is gone; launch files are in [Orbbec Camera Launch Files](./orbbec_sdk_ros2.md).

| Service | Accessor | Config type | What it does |
|---------|----------|-------------|--------------|
| `host` | `robot.services().host()` | `HostdConfig` | Host diagnostics and staged motion settings. No config domains |
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` | On-disk observability, plus `query_logs` / `get_store` |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` | Launches motion from `launch`. Default hardware is `MockComponents` |
| `xrt` | `robot.services().xrt()` | `XrtConfig` | On-demand headset receiver for onboard capture used by the VR skill |
| Orbbec launch files | `robot.services().host().orbbec_launch_files()` | — | No separate camera service handle. See [Orbbec Camera Launch Files](./orbbec_sdk_ros2.md) |
| `ros2` | `robot.services().ros2()` | `Ros2Config` | ROS 2 graph access |
| `tf` | `robot.services().tf()` | — | Robot-side frames. No start/stop |
| `urdf` | `robot.services().urdf()` | — | Model manifest and ranged reads. No start/stop |

The six process handles share:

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

## Typed configuration

Whole-robot config goes through `robot.configuration().get()` / `apply()`, which read and submit a `RobotConfig`.

```cpp
auto config = robot.configuration().get();
auto applied = robot.configuration().apply(config);
```

### Configuration entry

| Method | Meaning |
|--------|---------|
| `get()` | Read the current state as `RobotConfig` |
| `apply(patch)` | Merge touched bindings onto the current state, then CAS-apply |

`apply` waits up to 10 seconds by default (`config_apply_timeout`), since it may have to wait out a slot move.

### RobotConfig

`RobotConfig` exposes one `SlotBinding` accessor for each of the 23 slots, plus:

| Method | Meaning |
|--------|---------|
| `revision` | Revision carried over from the fetched state; 0 when unknown |
| `to_yaml()` | Render the merged `robot_config` document, untouched rows preserved |
| `parse_yaml(text)` | Parse bindings from text; unknown fields survive via `to_yaml` |
| `domain_updates()` | Config-domain updates for every touched binding |
| `set_skill_enabled(id, enabled)` | Change `enabled` on an existing row; unknown ids throw |
| `set_service_enabled(id, enabled)` | Same |
| `set_strategy_enabled(id, enabled)` | Same |

### SlotBinding

| Method | Meaning |
|--------|---------|
| `bind(adapter_id, config_json, required, enabled, node_id)` | Bind the slot to an adapter, optionally with typed config JSON |
| `unbind()` | Remove the binding |
| `touched()` | Whether this binding was modified |
| `adapter_id()` / `config_json()` | Read the current binding |

```cpp
auto config = robot.configuration().get();
config.left_arm().bind("fabot_arm", "{}", true, true, std::nullopt);
robot.configuration().apply(config);
```

Only rows touched by `bind` / `unbind` are rewritten; the server preserves the rest verbatim.

:::note Write rules for the three enable tables
`set_skill_enabled` / `set_service_enabled` / `set_strategy_enabled` only touch the `enabled` field of an **existing** row: `false` is always written, while `true` is written only when the row already had `enabled`. Unknown ids are rejected rather than added.
:::

## See also

- [The Robot Facade](../robot.md): where these entries sit on `Robot`
- [Core Types](../../usage/basics/commands-operations.md): `Result` and synchronous call semantics
- [Differences from Python](../../usage/testing/migration.md): skill projection and config entry differences
- [Configuration Management](../../../python/examples/configuration.md): the conceptual config model
- [Platform Services](../../../python/usage/configuration/services.md): service lifecycle semantics
