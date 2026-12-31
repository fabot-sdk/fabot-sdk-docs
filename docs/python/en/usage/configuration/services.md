---
title: Platform Services
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Platform Services

> Since 1.2.0-alpha.4 · All service handles expose `start()`, `stop()`, `restart()`, `status()` and `is_running()`. Dependency and interlock checks still apply.

To start dependencies too, use `start(with_deps=True)`. After checking downstream impact, use `stop(cascade=True)` to stop dependents. Check the final result using the operation receipt.

## Entries and services

`robot.services` is an attribute. Process handles expose `SERVICE_ID` and `CONFIG`.

| Property | service id | Handle | Config type |
|----------|-----------|--------|-------------|
| `robot.services.host` | `fabot_hostd` | `HostdServiceHandle` | `HostdConfig` |
| `robot.services.ros2` | `fabot_ros2` | `Ros2ServiceHandle` | `Ros2Config` |
| `robot.services.obs_collector` | `fabot_obs_collector` | `ObsCollectorServiceHandle` | `ObsCollectorConfig` |
| `robot.services.ocs2` | `fabot_ocs2` | `Ocs2ServiceHandle` | `Ocs2Config` |
| `robot.services.xrt` | `fabot_xrt` | `XrtServiceHandle` | `XrtConfig` |
| `robot.services.inex` | `fabot_inex` | `InexServiceHandle` | `InexConfig` |
| `robot.services.media` | `fabot_media` | `MediaServiceHandle` | `MediaConfig` |
| `robot.services.mediamtx` | `fabot_mediamtx` | `MediamtxServiceHandle` | `MediamtxConfig` |
| `robot.services.rmw_zenohd` | `fabot_rmw_zenohd` | `RmwZenohdServiceHandle` | `RmwZenohdConfig` |
| `robot.services.time_sync` | `fabot_time_sync` | `TimeSyncServiceHandle` | `TimeSyncConfig` |
| `robot.services.vr_video` | `fabot_vr_video` | `VrVideoServiceHandle` | `VrVideoConfig` |
| `robot.services.host.orbbec_launch_files` | — | Host service method | `list[HostOrbbecLaunchFile]` |
| `robot.services.tf` | `fabot_tf` | `TfServiceHandle` | `TfConfig` |
| `robot.services.urdf` | `fabot_urdf` | `UrdfServiceHandle` | `UrdfConfig` |
| `robot.services.kinematics` | `fabot_kinematics` | `KinematicsServiceHandle` | `KinematicsConfig` |

[`robot.services.inex`](../../reference/services/inex.md) exposes monitoring status and local `runtime` settings. The scenario stores the startup policy. Submit settings separately while the workload is idle, motion and monitoring are stopped, and no configuration is pending.

- `host` is the robot-host entry for diagnostics and staged motion settings. See "Host service" below.
- `ros2` queries and calls nodes, topics, services, actions, and parameters. See "ROS 2 graph access" below.
- `obs_collector` persists logs, metrics, events, and freeze snapshots. See "Observability collector" below.
- `ocs2` launches motion from `launch` on the next start. The default `hardware` is `mock_components`. Fields are in [ocs2](../../reference/services/ocs2.md).
- `xrt` is the on-demand headset receiver used for onboard capture by the VR skill. See "Headset receiver" below.
- Camera launch files come from `robot.services.host.orbbec_launch_files()`. See [Orbbec Camera Launch Files](../../reference/services/orbbec_sdk_ros2.md).
- `tf` is the robot-side frame service. See "Frames" below. The client tree is `robot.frames`.
- `urdf` reads the model manifest and resource ranges. See "Model resources" below. The whole model is `robot.urdf.load()`.

All services support configuration reads. Handles with no configuration domains have no writable settings.

## Platform operations

| Operation | Description |
|-----------|-------------|
| `start()` / `stop()` / `restart()` | Lifecycle control |
| `status()` | `ServiceState` snapshot |
| `is_running()` | Running check (same as `status().is_running`) |
| `get_config()` / `set_config(cfg)` | Read / CAS-update the service config (raises `ConfigurationConflict`) |

```python
svc = robot.services.ros2                # Ros2ServiceHandle
svc.start()
print(svc.status(), svc.is_running())

cfg = svc.get_config()                  # typed config dataclass
svc.set_config(cfg)                     # CAS; raises ConfigurationConflict
```

## Lifecycle control

`start()` / `stop()` / `restart()` are synchronous: they submit the desired state and raise `FabotError` when the request fails (see [Error Handling](../diagnostics/errors.md)). Process transitions are asynchronous, so confirm with `status()` / `is_running()` after the call, or subscribe to `service_state_changed`.

:::warning
`stop()` / `restart()` affect everything that depends on the service. While `ros2` restarts, all ROS 2 graph and action access through it is unavailable; while `obs_collector` restarts, observability data stops being persisted.
:::

## State query

`status()` returns `ServiceState`:

| Field | Type | Description |
|-------|------|-------------|
| `service_id` | `str` | Service id (such as `fabot_ros2`) |
| `desired` | `ServiceDesiredState` | Desired state: `Unknown` / `Running` / `Stopped` |
| `state` | `ServiceRunState` | Observed state: `Unknown` / `Starting` / `Ready` / `Stopping` / `Stopped` / `Failed` |
| `pid` | `int` | Process id (`-1` when not running) |
| `restart_count` | `int` | Cumulative restarts |
| `source_instance_id` | `str` | Source instance id |

Two convenience properties: `is_running` (`state` is `Starting` or `Ready`) and `is_ready` (`state` is `Ready`).

## Service configuration

`get_config()` returns a typed config dataclass (`to_yaml()` / `from_yaml()` / `field_options()`); `set_config(cfg)` commits with CAS and raises `ConfigurationConflict` on contention (see [Error Handling](../diagnostics/errors.md)), returning the freshly read config on success.

```python
from fabot.errors import ConfigurationConflict

svc = robot.services.obs_collector
cfg = svc.get_config()
print(cfg.to_yaml())                    # the effective obs config

cfg.obs.retention_days.log = 14         # strongly typed; enum fields accept strings
try:
    cfg = svc.set_config(cfg)           # CAS; returns the latest config
except ConfigurationConflict:
    cfg = svc.get_config()              # re-read, merge, retry
```

`ObsCollectorConfig.field_options()` lists the legal values per field, which is convenient for building dropdowns. Treat the returned tuples as the source of truth — enums are added and removed between releases, so do not hard-code candidate lists. The retry pattern is the same as for robot configuration, see [Configuration](./configuration.md).

`obs_collector` reads its config only at start: after saving, call `stop()` then `start()` for it to take effect.

## ROS 2 graph access

`robot.services.ros2` bridges the local ROS 2 graph. Query methods are short Commands reading a server-side cache; `wait_ms` is how long to wait for the graph to converge (milliseconds):

```python
svc = robot.services.ros2
print(svc.list_nodes(include_hidden=False, wait_ms=500))
print(svc.list_topics(include_hidden=False, wait_ms=500))
print(svc.topic_info(name="/scan", include_hidden=False, wait_ms=500))
print(svc.list_parameters(node="/controller_manager", include_hidden=False, wait_ms=500))
```

| Method | Description |
|--------|-------------|
| `list_nodes` / `node_info` | List nodes / read one node |
| `list_topics` / `topic_info` | List topics / read one topic's endpoints and type |
| `list_services` / `service_type` | List services / query a service type name |
| `list_actions` | List actions |
| `call_service(name, message_type, payload)` | Call a service; `payload` is a JSON string and the result is a JSON string |
| `publish(name, message_type, payload)` | Publish one message |
| `subscribe(name, message_type, reliability, depth)` / `unsubscribe(subscription_id)` | Subscribe to a topic; subsequent messages arrive through the `robot.services.ros2.messages()` channel |
| `get_parameter` / `set_parameter` / `list_parameters` | Node parameter access (values are JSON strings too) |
| `send_goal(...)` | Send an action goal, returns `SendGoalOperation` |
| `listen(name, message_type, reliability=0, depth=10)` | Open a message channel for received messages |

Short Commands default to 3000 ms; `call_service` / `publish` / `send_goal` require `timeout_ms`, and `set_parameter` defaults to 10000 ms. Everything crosses the boundary as JSON strings — do not assume Python objects for specific message types.

`Ros2Config` has a single `node` domain (`node_name` / `namespace`). The ROS 2 domain id lives in `robot.environments.ros2`, not in service config.

## Observability collector

`robot.services.obs_collector` manages how observability data lands on disk: quota, per-kind size and retention, and the freeze window.

```python
svc = robot.services.obs_collector
cfg = svc.get_config()
print(cfg.obs.quota_percent, cfg.obs.retention_days.log)
print(svc.status())
```

Main fields of `ObsCollectorConfig.obs`:

| Field | Description |
|-------|-------------|
| `quota_percent` | Partition quota ceiling (percent) |
| `max_size_mb.log` / `metric` / `event` | Per-file size ceiling per kind |
| `retention_days.log` / `metric` / `freeze` / `event` | Retention in days per kind |
| `freeze_pre_sec` / `freeze_post_sec` / `freeze_cooldown_sec` | Freeze snapshot window and cooldown |
| `maintenance_interval_sec` | Cleanup interval |
| `queue_capacity` | Write-queue length |
| `flight_recorder_mb` / `max_frame_kb` | Flight-recorder memory budget and per-frame cap |

Read disk usage and the freeze list with `get_store()`. Read log history with `query_logs()`. Read metric history with `query_metrics()` or `query_metrics_page()`. Attributes on the return objects are camelCase. Fields are in [ObsCollector](../../reference/services/obs_collector.md).

```python
store = svc.get_store()
logs = svc.query_logs(min_level="WARN", limit=50)
metrics = svc.query_metrics(limit=50)
page = svc.query_metrics_page(limit=100)
```

## Host service

`robot.services.host` is the robot-host entry: diagnostics, a camera shared-memory probe, and staged motion settings. Process methods are `start` / `stop` / `restart` / `status` / `is_running`. Config uses `get_config` / `set_config` / `edit_config`. Business methods are in [host](../../reference/services/host.md).

## Headset receiver

`robot.services.xrt` starts and stops the headset receiver on demand for onboard capture used by the VR skill. The handle only offers process control, status, and the `capture` config. It has no business commands. Capture overview and diagnostics are queried on the VR skill: `get_capture_status()` and `get_capture_diagnostics()`. See [xrt](../../reference/services/xrt.md) and [VR teleop](../../reference/skills/vr_teleop.md).

```python
xrt = robot.services.xrt
if not xrt.is_running():
    xrt.start()
print(xrt.status(), xrt.get_config().capture.stop_timeout_ms)
```

## Frames

`robot.services.tf` reads and writes robot-side frames: `get_tree`, `lookup_transform`, `set_frame`, `remove_frame`, `set_tool`, `apply_calibration`, and `dynamic_stream`. The client entry `robot.frames` is separate. See [Frames](../../reference/frames.md) and [tf](../../reference/services/tf.md).

## Model and kinematics

`robot.services.urdf` uses `get_manifest()` / `query_manifest()` for manifests, `read_resource()` for byte ranges, and `model_changed()` for change notifications. For caching, role prefetch, and joint mapping, use `robot.urdf.info()`, `robot.urdf.load()`, and `robot.events.model_changed` — see [urdf](../../reference/services/urdf.md).

`robot.kinematics` (alias of `robot.services.kinematics`) provides read-only `compute_fk`, `compute_ik`, `get_motion_limits`, `check_collision`, and `validate_trajectory` against pinned model snapshots without taking control locks — see [kinematics](../../reference/services/kinematics.md).

## Runtime environment configuration

`robot.environments` reads and writes runtime environment config; currently only `ros2`. It differs from `robot.services.ros2`: the former is **configuration** (domain id, localhost-only, router), the latter is a **process**.

```python
env = robot.environments.ros2
print(env.get_config().communication.domain_id)

cfg = env.get_config()
cfg.communication.domain_id = 42
env.set_config(cfg)                     # CAS; raises ConfigurationConflict
```

`Ros2EnvironmentHandle` only offers `get_config()` / `set_config()` / `edit_config()`; there is no `start()` / `stop()`.

## Observing service state

Service transitions are pushed through `robot.events.service_state_changed` (`ServiceStateChangedEvent`):

```python
def on_service_state(event):
    st = event.service_state                # ServiceState
    print(st.service_id, st.desired, st.state, st.is_running)

token = robot.events.service_state_changed.subscribe(on_service_state)
```

Callbacks run on the SDK I/O thread: keep them short and never call blocking APIs such as `start()`; see [Events & Data Channels](../data/events-channels.md).

:::note
`Robot.mock()` provides `robot.services`, but control operations merely succeed and state stays in memory. Tests that need real service behaviour still require a robot or a platform test environment, see [Mock Testing](../testing/mock.md).
:::

## Related

- Service API reference: [Platform Services Overview](../../reference/services/index.md)
- Config-domain access and conflict retries: [Configuration](./configuration.md)
- Service state events and subscription conventions: [Events & Data Channels](../data/events-channels.md)
