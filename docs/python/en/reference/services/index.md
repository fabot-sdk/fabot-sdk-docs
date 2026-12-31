---
title: Platform Services Overview
status: draft
description: "Overview of platform services. Entries are robot.services, robot.environments, and robot.strategies.recovery_strategy. Process handles read ServiceState with status()."
owner: fabot-core
updated: 2026-12-31
---

# Platform Services Overview

## Module Overview

- Entries: `robot.services` (attribute), `robot.environments` (attribute), `robot.strategies.recovery_strategy` (attribute)
> Since 1.2.0-alpha.4 · All service handles expose `start()`, `stop()`, `restart()`, `status()` and `is_running()`. Dependency and interlock checks still apply.

To start dependencies too, use `start(with_deps=True)`. After checking downstream impact, use `stop(cascade=True)` to stop dependents. Check the final result using the operation receipt.
- `ocs2` only starts, stops, and stores config. `xrt` only starts, stops, stores config, and publishes the receiver-exit event. It has no business commands. `host`, `ros2`, `obs_collector`, `tf`, `urdf`, and `kinematics` also publish business methods.

| Property | service id | Handle | Config type | Config domains | Chapter |
|----------|-----------|--------|-------------|----------------|---------|
| `robot.services.host` | `fabot_hostd` | `HostdServiceHandle` | `HostdConfig` | (none) | [host.md](./host.md) |
| `robot.services.ros2` | `fabot_ros2` | `Ros2ServiceHandle` | `Ros2Config` | `node` | [ros2.md](./ros2.md) |
| `robot.services.obs_collector` | `fabot_obs_collector` | `ObsCollectorServiceHandle` | `ObsCollectorConfig` | `obs` | [obs_collector.md](./obs_collector.md) |
| `robot.services.ocs2` | `fabot_ocs2` | `Ocs2ServiceHandle` | `Ocs2Config` | `launch` | [ocs2.md](./ocs2.md) |
| `robot.services.xrt` | `fabot_xrt` | `XrtServiceHandle` | `XrtConfig` | `capture` | [xrt.md](./xrt.md) |
| `robot.services.inex` | `fabot_inex` | `InexServiceHandle` | `InexConfig` | `runtime` | [inex.md](./inex.md) |
| `robot.services.media` | `fabot_media` | `MediaServiceHandle` | `MediaConfig` | `media` | [media.md](./media.md) |
| `robot.services.mediamtx` | `fabot_mediamtx` | `MediamtxServiceHandle` | `MediamtxConfig` | — | [mediamtx.md](./mediamtx.md) |
| `robot.services.rmw_zenohd` | `fabot_rmw_zenohd` | `RmwZenohdServiceHandle` | `RmwZenohdConfig` | — | [rmw_zenohd.md](./rmw_zenohd.md) |
| `robot.services.time_sync` | `fabot_time_sync` | `TimeSyncServiceHandle` | `TimeSyncConfig` | `time_sync` | [time_sync.md](./time_sync.md) |
| `robot.services.vr_video` | `fabot_vr_video` | `VrVideoServiceHandle` | `VrVideoConfig` | `stream` | [vr_video.md](./vr_video.md) |
| `robot.services.host.orbbec_launch_files` | — | Host service method | `list[HostOrbbecLaunchFile]` | — | [orbbec_sdk_ros2.md](./orbbec_sdk_ros2.md) |
| `robot.services.tf` | `fabot_tf` | `TfServiceHandle` | `TfConfig` | `tf` | [tf.md](./tf.md) |
| `robot.services.urdf` | `fabot_urdf` | `UrdfServiceHandle` | `UrdfConfig` | `model` | [urdf.md](./urdf.md) |
| `robot.services.kinematics` | `fabot_kinematics` | `KinematicsServiceHandle` | `KinematicsConfig` | — | [kinematics.md](./kinematics.md) |
| `robot.environments.ros2` | `fabot_env_ros2` | `Ros2EnvironmentHandle` | `Ros2EnvironmentConfig` | `communication` | [ros2_environment.md](./ros2_environment.md) |

[`robot.services.inex`](./inex.md) exposes monitoring status and local `runtime` settings. The scenario stores the startup policy. Submit settings separately while the workload is idle, motion and monitoring are stopped, and no configuration is pending.

Process handles expose `SERVICE_ID` / `CONFIG`. `host`, `ros2`, `obs_collector`, `xrt`, `tf`, `urdf`, and `kinematics` inherit the matching proxy, so they also have `events` / `health()` / `faults()`. `ocs2` does not.

`ocs2` launches motion from `launch` on the next start. The default `hardware` is `mock_components`. `xrt` is the on-demand headset receiver used for onboard capture by the VR skill. See [xrt](./xrt.md). Camera launch files come from `robot.services.host.orbbec_launch_files()`. See [Orbbec Camera Launch Files](./orbbec_sdk_ros2.md).

For service semantics see [Platform Services](../../usage/configuration/services.md).

## API Overview

All services support configuration reads. Handles with no configuration domains have no writable settings.

| Name | Kind | Description |
|------|------|-------------|
| `start` / `stop` / `restart` | Command | Request the target process state. These three methods take no timeout argument. |
| `status` | Command | Read the process snapshot `ServiceState`. |
| `is_running` | Command | Running check (same as `status().is_running`). |
| `get_config` | Command | Read the service config (typed dataclass). |
| `set_config` | Command | CAS-commit the config; raises `ConfigurationConflict`. |
| `edit_config` | Context manager | Read-modify-write, committing only changed domains on exit. |

`HostdConfig` has no config domain. The other domains are in the table above. Service-specific methods are in the matching chapter.

## Methods

Signatures below are authoritative for names and defaults. Config fields are snake_case. Attributes on command return objects are camelCase, for example `timestampUs`.

### start / stop / restart

Request the target process state. All three return `None`.

```python
robot.services.<name>.start() -> None
robot.services.<name>.stop() -> None
robot.services.<name>.restart() -> None
```

Control calls are synchronous: they submit the desired state and raise `FabotError` when the request fails. Process transitions are asynchronous, so confirm with `status()` / `is_running()` after the call, or subscribe to `robot.events.service_state_changed`. `start()` / `stop()` / `restart()` take no timeout argument.

:::warning
`stop()` / `restart()` affect everything that depends on the service. While `ros2` restarts, all ROS 2 graph and action access through it is unavailable; while `obs_collector` restarts, observability data stops being persisted.
:::

### status / is_running

```python
robot.services.<name>.status() -> ServiceState
robot.services.<name>.is_running() -> bool
```

**Returns** `ServiceState`

| Field | Type | Description |
|-------|------|-------------|
| `service_id` | `str` | Service id (such as `fabot_ros2`) |
| `desired` | `ServiceDesiredState` | Desired state: `Unknown` / `Running` / `Stopped` |
| `state` | `ServiceRunState` | Observed state: `Unknown` / `Starting` / `Ready` / `Stopping` / `Stopped` / `Failed` |
| `pid` | `int` | Process id; `-1` when not running |
| `restart_count` | `int` | Cumulative restarts |
| `source_instance_id` | `str` | Source instance id |

Two convenience properties: `is_running` (`state` is `Starting` or `Ready`) and `is_ready` (`state` is `Ready`).

When the platform has no row for the service, `status()` returns a snapshot with `service_id` filled and everything else at defaults rather than raising.

### get_config / set_config / edit_config

```python
robot.services.<name>.get_config() -> <Config>
robot.services.<name>.set_config(config, *, only_domains=None) -> <Config>
robot.services.<name>.edit_config()  # context manager
```

**Parameters** (`set_config`)

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `config` | the service's config dataclass | (required) | Target config |
| `only_domains` | `set[str] \| None` | `None` | Commit only these domains; `None` means all |

`set_config()` commits with CAS and returns the freshly read config on success; it raises `ConfigurationConflict` when the service state conflicts. `edit_config()` is the simplest form:

```python
from fabot.errors import ConfigurationConflict

with robot.services.ros2.edit_config() as cfg:
    cfg.node.namespace = "/robot"
# only changed domains are committed on exit
```

The equivalent explicit form:

```python
cfg = robot.services.obs_collector.get_config()
cfg.obs.retention_days.log = 14       # enum fields accept strings
try:
    cfg = robot.services.obs_collector.set_config(cfg)
except ConfigurationConflict:
    cfg = robot.services.obs_collector.get_config()   # re-read, merge, retry
```

All config classes provide `to_yaml()` / `from_yaml(text)` / `field_options()` / `field_help()` / `field_labels()`. Read enum choices from `field_options()` rather than hard-coding them.

## Channels

`ros2` has `messages()`, `tf` has `dynamic_stream()`, and `urdf` has `model_changed()`. The other services have no data channel.

## Events

**Service state transitions** arrive on the robot-wide event `robot.events.service_state_changed`, whose payload field is `service_state` (`ServiceState`):

```python
def on_service_state(event):
    st = event.service_state
    print(st.service_id, st.desired, st.state, st.is_running)

token = robot.events.service_state_changed.subscribe(on_service_state)
```

`host`, `ros2`, `obs_collector`, `xrt`, `tf`, `urdf`, and `kinematics` expose `fault_changed` / `lifecycle_changed` on `events`. `xrt` also publishes the receiver-exit event `arm_teleop_launch_exited`. `ocs2` has no `events`.

Callbacks run on the SDK I/O thread: keep them short and never call blocking APIs such as `start()`.

## Exceptions

Service control and query failures raise `FabotError` subclasses: `Timeout`, `NotFound` for an unknown service, `InvalidArgument` for bad arguments and `ResourceConflict` for contention; a conflicting config commit raises `ConfigurationConflict`. See [Error Handling](../../usage/diagnostics/errors.md) for the full hierarchy.

## Status

Process handles use `status()` (`ServiceState`, fields above). Handles that inherit a proxy also have `health()` and `lifecycle()`. `tf` and `urdf` have no `status()`.

Config fields and defaults per service are in the respective chapter.

## Resources

A service's `start` / `stop` / `restart` are platform control commands and occupy no capability resource.

| Service | Resource | Policy | Occupied by |
|---------|----------|--------|-------------|
| `ros2` | `goal` | `queue` | `send_goal` |
| `obs_collector` | — | — | No Operations |

## Strategies

`robot.strategies` and `recovery_strategy` are both attributes, not methods:

```python
recovery = robot.strategies.recovery_strategy
cfg = recovery.get_config()
```

`RecoveryStrategy` is `FabotRecoveryStrategyProxy`. The config type is `RecoveryStrategyConfig`, `STRATEGY_ID` is `fabot_recovery_strategy`, and the only domain is `recovery`. The main entry is `get_config()` / `set_config(config)` / `edit_config()`.

Fields under `recovery`:

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `waist_power.mode` | `auto` / `can` / `skip` | `auto` | How waist motor power is probed |
| `waist_power.interface` | `str` | `""` | CAN interface. Empty means auto-detect |
| `waist_power.probe_kind` | `read_sdo` / `passive` | `read_sdo` | Probe method |
| `waist_power.node_ids` | `list[float]` | `[1.0, 2.0]` | CANopen node ids included in the probe |
| `waist_power.timeout_ms` | `int` | `10000` | How long to wait for power ready, milliseconds |
| `waist_power.settle_ms` | `int` | `200` | Settle time after power is ready, milliseconds |
| `ocs2.service_id` | `str` | `fabot_ocs2` | Motion service id to restore |
| `ocs2.restore_on_release` | `bool` | `True` | Restore motion after e-stop release and power readiness. A hardware stop permits one managed service restart if joint feedback stays stale |
| `ocs2.ready_timeout_ms` | `int` | `15000` | How long to wait for that service to become ready |
| `hardware_estop.enabled` | `bool` | `True` | Sync chassis hardware e-stop into the platform latch |
| `hardware_estop.chassis_slot` | `str` | `chassis` | Chassis slot that publishes the hardware e-stop |
| `hardware_estop.source_id` | `str` | `fabot_recovery_strategy.hardware_estop` | Source recorded on the latch. Clear withdraws only this source |
| `hold_slots` | `list[str]` | `body`, `left_arm`, `right_arm`, `arms`, `head`, `motion` | Slots kept inhibited until recovery is ready |

Read enum tokens from `RecoveryStrategyConfig.field_options()`.

## Related

- Service concepts, lifecycle and config caveats: [Platform Services](../../usage/configuration/services.md)
- Config-domain access and conflict retries: [Configuration](../../examples/configuration.md)
- Runtime environment config: [ros2_environment.md](./ros2_environment.md)
- Diagnostic codes: [Diagnostic Code Reference](../error-codes.md)
- Service behaviour under Mock: [Mock Testing](../../examples/mock.md)
