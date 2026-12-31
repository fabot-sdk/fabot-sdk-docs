---
title: Robot Entry
status: draft
description: The complete fabot::Robot interface — connect overloads including per-slot mixed mock, from_backend and mock, the 23 slot accessors, the estop / logs / metrics / events / configuration / connection entries, plus status, info, faults, the model, frame alignment, the scenario library, the supervisor, self-check and wait_ready.
owner: fabot-core
updated: 2026-12-31
---

# Robot Entry

`fabot::Robot` is the C++ SDK's product entry point, the counterpart of Python's `fabot.Robot`. It is move-only and non-copyable, declared in `<fabot/robot.hpp>`.

```cpp
#include <fabot/robot.hpp>

auto future = fabot::Robot::connect("127.0.0.1", 7557);
auto result = future.get();
if (!result) {
    return 1;
}
auto robot = std::move(result.value());
robot.wait_ready();
// ...
robot.close();
```

## API overview

| Name | Kind | Meaning |
|------|------|---------|
| `connect(config, options)` | static, `Future<Robot>` | Connect using a `ClientConfig` |
| `connect(ip, port, options)` | static, `Future<Robot>` | Connect using an address and port |
| `connect(config, options, application, mock_slots)` | static, `Future<MockRobot>` | Mix selected slots onto the local mock; see below |
| `connect(ip, port, options, application, mock_slots)` | static, `Future<MockRobot>` | Same, with an explicit address |
| `from_backend(backend, options)` | static, `Robot` | Build from a custom backend, synchronous |
| `from_backend(backend, options, mock_slots)` | static, `MockRobot` | Mix selected slots on a custom backend |
| `mock()` | static, `MockRobot` | Offline mock; opens no transport — see [Mock](../examples/mock.md) |
| `is_mock_slot(slot_id)` | `bool` | Whether that slot runs on the local mock |
| `sdk_version()` | static, `std::string` | SDK version, matching Python `Robot.sdk_version` |
| `<slot>()` | 23 slot accessors | Return a proxy reference; see the table below |
| `estop()` / `logs()` / `metrics()` / `events()` / `manager()` | Robot-wide domain entries | See [Domain entries](#domain-entries) |
| `configuration()` / `connection()` | Config and connection | `configuration().get()` / `apply()` — see [Domain entries](#domain-entries) |
| `services()` / `environments()` / `skills()` / `strategies()` | Platform entries | See [Skills Overview](./skills/index.md) and [Platform Services Overview](./services/index.md) · [`robot.services().inex()`](./services/inex.md), [`media`](./services/media.md), [`mediamtx`](./services/mediamtx.md), [`rmw_zenohd`](./services/rmw_zenohd.md), [`time_sync`](./services/time_sync.md), [`vr_video`](./services/vr_video.md) |
| `frames()` | Frames | Returns `fabot::FrameSystem&` — see [Frames](./frames.md) |
| `urdf()` | Model | Returns `UrdfClient` — see [Domain entries](#urdf) |
| `kinematics()` | Kinematics | Returns `services().kinematics()` for read-only FK/IK and trajectory preview — see [Kinematics Service](./services/kinematics.md) |
| `scenarios()` | Scenario library | Returns `Robot::Scenarios` — see [Domain entries](#scenarios) |
| `status()` | Command | Run state plus partial slot bags, as `RobotStatus` |
| `info(timeout)` | Command | `RobotInfo`; the system version is `system_version` |
| `faults()` | Command | Per-slot aggregated `RobotFaults` |
| `freeze(reason, code, source, attrs)` | Command | Freeze the observability flight recorder |
| `ping(payload, count, timeout)` | Command | Runtime round-trip latency, 1000 ms by default |
| `self_check(timeout)` | Command | Run IBIT across usable slots in spec order |
| `has_adapter(slot_id)` | Command | Whether the slot is placed with a non-empty adapter id |
| `wait_ready(slots)` | Command | Wait for enabled, essential, bound slots |
| `close()` | — | Close subscriptions and the transport |

### Mixing live slots with a local mock

Overloads that take `MockSlots` (`std::vector<std::string>`) return `MockRobot`. `from_config` and `from_endpoint` have no such parameter and still return `Future<Robot>`. `SdkApplication` may be `{}`.

```cpp
[[nodiscard]] static fabot::client::Future<MockRobot> connect(
    fabot::client::ClientConfig config,
    fabot::client::ClientOptions options,
    fabot::client::SdkApplication application,
    MockSlots mock_slots);
[[nodiscard]] static fabot::client::Future<MockRobot> connect(
    std::string ip, std::uint16_t port,
    fabot::client::ClientOptions options,
    fabot::client::SdkApplication application,
    MockSlots mock_slots);
[[nodiscard]] static MockRobot from_backend(
    std::shared_ptr<fabot::client::ClientBackend> backend,
    fabot::client::ClientOptions options,
    MockSlots mock_slots);
[[nodiscard]] bool is_mock_slot(std::string_view slot_id) const noexcept;
```

Every id has to be a known slot; anything else throws `std::invalid_argument` (`unknown mock slot: ...`). An empty vector still returns `MockRobot`, and no slot is marked mock.

Listed slots answer only through local mock callbacks. Every other slot, skills, and robot-wide queries such as `info()`, stay on the live connection. `MockRobot` slot accessors all return mock proxies; only listed slots accept `on_*`. `is_mock_slot(slot_id)` is `true` for a listed slot. Calling `on_*` on a slot that was not listed throws `std::logic_error` with `mock hooks require Robot::mock() or a selected mock slot`. Calling a listed slot before its hook is registered throws `fabot::client::SdkError`, and the message contains `is not stubbed`. An unset hook on `Robot::mock()` still returns a default-constructed value.

```cpp
auto future = fabot::Robot::connect(
    "127.0.0.1", 7557, {}, {}, fabot::MockSlots{"right_gripper"});
auto result = future.get();
if (!result) {
    return 1;
}
auto robot = std::move(result.value());
robot.right_gripper().on_get_opening([] { return 0.25; });
const auto mocked = robot.right_gripper().get_opening();
const auto live = robot.left_gripper().get_opening();
```

Hook spelling is in [Mock](../usage/testing/mock.md).

## Slot accessors

All synchronous, all returning a reference. When one capability occupies several slots, each accessor yields an independent instance.

| Module | Accessor | Return type |
|--------|----------|-------------|
| Body | `body()` | `fabot::body::BodyProxy&` |
| Arm | `left_arm()` / `right_arm()` | `fabot::arm::ArmProxy&` |
| Hand | `left_hand()` / `right_hand()` | `fabot::hand::HandProxy&` |
| Gripper | `left_gripper()` / `right_gripper()` | `fabot::gripper::GripperProxy&` |
| Head | `head()` | `fabot::head::HeadProxy&` |
| Chassis | `chassis()` | `fabot::chassis::ChassisProxy&` |
| Power | `power_1()` / `power_2()` | `fabot::power::PowerProxy&` |
| IO | `io()` | `fabot::io::IoProxy&` |
| Motion | `motion()` | `fabot::motion::MotionProxy&` |
| Arms | `arms()` | `fabot::arms::ArmsProxy&` |
| Camera | `head_camera()` / `chest_camera()` / `waist_camera()` / `left_wrist_camera()` / `right_wrist_camera()` | `fabot::camera::CameraProxy&` |
| Screen | `screen()` | `fabot::screen::ScreenProxy&` |
| Light | `light()` | `fabot::light::LightProxy&` |
| Voice | `voice()` | `fabot::voice::VoiceProxy&` |
| Lift | `lift()` | `fabot::lift::LiftProxy&` |

:::warning Accessors resolve on touch
Unlike Python, a C++ slot accessor resolves the slot as soon as you use it. To test whether a capability exists, ask `has_adapter("voice")` — do not rely on "accessing it did not throw". An unknown slot returns false.
:::

## Domain entries

### estop

| Method | Meaning |
|--------|---------|
| `engage(reason, source)` | Latch this source; returns `EstopState` |
| `release(reason, source)` | Withdraw the same source; the latch stays asserted while other sources remain |
| `status()` | Current `EstopState` |
| `is_asserted()` | Whether the latch is currently asserted |

The latch accounts per source: `release` withdraws the `source` you name, and an empty `source` is a distinct record from a named one. `active_sources` lists the sources still held.

### logs

| Method | Meaning |
|--------|---------|
| `subscribe(callback, min_level, slot)` | Live logs. The callback receives `Result<fabot::client::LogRecord>`; `min_level` defaults to `LogLevel::Info` and `slot` defaults to empty |
| `emit(...)` | Report a `LogRecord`, a batch of records, or a plain message |
| `debug` / `info` / `warn` / `error(message, action)` | Level-shortcut emitters; `action` defaults to `"custom"` |
| `freeze(reason, code, source, attrs)` | Same as `Robot::freeze`. `code` defaults to `0`; `source` and `attrs` default to empty |

History is not on `logs()`. Call `robot.services().obs_collector().query_logs(unit, slot, min_level, limit, timeout)` — defaults `""` / `""` / `""` / `200` / `10000ms` — which returns `std::vector<std::unique_ptr<fabot::telemetry::LogRecord>>`. The same query accepts a `fabot::obs_collector::LogQuery` (`unit` / `slot` / `min_level` / `limit`) and returns `LogHistory`. `min_level` is a string. See [Logs, Metrics & Observability](../usage/diagnostics/observability.md).

### metrics

| Method | Meaning |
|--------|---------|
| `subscribe(callback, name, unit)` | Subscribe to the metric stream |
| `snapshot()` | The SDK's own counters as `SdkMetricSnapshot` |
| `records()` | Project that snapshot into `MetricRecord`s |
| `emit(...)` / `gauge` / `counter` / `histogram` | Report custom metrics |

### events

| Method | Meaning |
|--------|---------|
| `subscribe(callback, name, slot)` | Subscribe to the whole event bus, optionally narrowed by name or slot |
| `emit(event)` / `emit(name, attrs, slot, capability_id, level, code, duration_ms)` | Publish a custom event |
| `estop_changed()` | `fabot.estop.changed` |
| `robot_state_changed()` | `fabot.robot.state_changed` |
| `registry_changed()` | `fabot.registry.changed` |
| `config_changed()` | `fabot.config.changed` |
| `operation_changed()` | `fabot.operation.changed` |
| `workload_changed()` | `fabot.workload.changed` |
| `service_state_changed()` | `fabot.service.state_changed` |
| `faults_changed()` | `fabot.faults.changed` |
| `reset_pressed()` | `fabot.reset.pressed`, a long press of the robot-wide reset button |
| `sdk_connected()` | `fabot.sdk.connected` |
| `sdk_disconnected()` | `fabot.sdk.disconnected` |
| `model_changed(callback)` | Subscribes to `fabot_urdf.model_changed`, delivering `Result<urdf_service::ModelChanged>` |

The entries from `estop_changed()` downward return typed event streams, each with `subscribe(callback)` delivering `Result<TypedEvent>`. `reset_pressed()` delivers `fabot::client::ResetPressedEvent`: `header` plus `reset_pressed.chip` (`std::string`) and `reset_pressed.line` (`std::uint32_t`).

`sdk_connected()` delivers `Result<fabot::client::SdkConnectedEvent>`; the payload is `sdk_connected`. `SdkConnected` carries the identity fields plus `manager_instance_id` (`std::string`) and `revision` (`std::uint64_t`). `sdk_disconnected()` delivers `SdkDisconnected`, which adds `reason` (`std::string`), `last_seen_at_us` (`std::uint64_t`) and `duration_ms` (`std::uint64_t`). The identity fields match a session row from `sdk_sessions()`; see [manager](#manager).

### strategies

`strategies().recovery_strategy()` returns the recovery-strategy handle. This page only shows how to reach it — see [Platform Services Overview](./services/index.md).

### urdf

`urdf()` returns a `UrdfClient`. `info(UrdfOptions)` reads only the manifest (`UrdfManifest`); `load(UrdfOptions)` pins a snapshot and downloads XML (supporting `source`, `cache_dir`, `cache_bytes`, `max_bytes`, `timeout`, shared `std::atomic_bool` `cancel`, and `prefetch_roles`). The returned `UrdfModel` inherits `UrdfManifest` and provides `xml`, `asset_paths`, `read_asset(uri)`, `prefetch(roles, max_concurrency)`, `joint_positions(slot, positions)` (up to 8 mimic levels), and `export_to(directory)`. Subscribe to updates via `robot.events().model_changed(callback)`. See [Model Service (Urdf)](./services/urdf.md).

### kinematics

`kinematics()` returns `services().kinematics()`, providing read-only forward/inverse kinematics, motion limits, collision checks, and trajectory validation (`compute_fk`, `compute_ik`, `get_motion_limits`, `check_collision`, `validate_trajectory`) with no control locks. See [Kinematics Service (Kinematics)](./services/kinematics.md).

### scenarios

Use [Scenarios](./scenarios.md) to inspect (`list`, `current`, `get`), edit (`create`, `update`, `remove`) and deploy (`activate`, `restore`) scenes over a non-mock connection.

### manager

See [workload and modules](./manager.md#workload) for runtime control. Robot events `operation_changed` and `workload_changed` report operation progress and workload state changes.

`manager()` returns `Robot::Manager` for supervisor snapshots (`snapshot`), online SDK sessions (`sdk_sessions`), `Result<T>`-returning single-unit control (`status`, `start`, `stop`, `restart`, `reload`, `reprobe`), and whole-deployment lifecycle (`runtime`, `start`, `stop`, `restart`, `result`). See [Manager](./manager.md) for full signatures and struct definitions.

The observability store snapshot is not on `Robot`. Use `robot.services().obs_collector().get_store(timeout = 10000ms)`, which returns `fabot::obs_collector::ObsStore`. Fields are in [Logs, Metrics & Observability](../usage/diagnostics/observability.md).

### configuration

`configuration()` returns `Robot::Configuration` for CAS-committed `get()` / `apply(patch)` (`RobotConfig`, `SlotBinding`, and skill/service/strategy switches), plus `configuration().motion()` (`plan`, `settings`, `stage`, `apply`) and `configuration().camera()` (`orbbec_launch_files`) forwarding directly to the host service. See [Robot Configuration (Configuration)](./configuration.md) for full signatures and types.

### connection

| Method | Meaning |
|--------|---------|
| `is_connected()` | Whether the connection is up |
| `connected()` | Alias of the above |
| `subscribe(callback)` | Connection-state changes, delivering `ConnectionState` |

## Robot-wide queries

| Method | Returns | Meaning |
|--------|---------|---------|
| `status()` | `RobotStatus` | Subclasses `fabot::client::RobotState` (`mode` / `health` / `root_causes` / `domains`, plus `is_running()` and the other helpers) and adds `slots` and `entries` |
| `info(timeout = {})` | `RobotInfo` | `system_version` is the robot system version; also `capabilities` / `nameplate` / `bom` / `wiring` / `urdf` / `xacro` / `mesh`, the last of those as `std::optional` |
| `faults()` | `RobotFaults` | Faults aggregated per slot |
| `ping(...)` | `PingReport` | RTT statistics (min / max / mean / p50 / p99) |
| `self_check(timeout)` | `RobotSelfCheck` | One IBIT per usable slot, in spec order |
| `has_adapter(slot_id)` | `bool` | Placed with a non-empty adapter id only |
| `wait_ready(slots)` | `void` | With explicit `slots`, wait for those only |
| `close()` | `void` | Close subscriptions, reset proxies, publish the disconnect and close the transport |

`slots` is a `SlotStatuses`: `generation` / `revision`, plus optional `power_1` / `power_2` / `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` / `screen` / `voice` / `lift`. `entries` is `std::vector<fabot::client::RobotStatusEntry>`, each row holding `slot_id` / `capability_id` / `status`. The run-state `revision` is on `RobotStatus` itself; the status-document revision is `slots.revision`.

`RobotInfo::capabilities` maps to `CapabilityInfo` (`type` and `identity`). `Nameplate` always has `version` / `id` / `manufacturer` / `model` / `serial`; the other nameplate fields are `std::optional`. `UrdfInfo` holds optional `path`, `hash`, `snapshot`, `model_id`, `source`, `execution_mode`, `consistency`, `config_digest`, and `complete`; `XacroInfo` is `path`; `MeshInfo` is `dirs`.

```cpp
const auto status = robot.status();
if (status.is_estopped()) {
    // status.mode / status.health / status.root_causes
}
if (status.slots.power_1) {
    // status.slots.power_1->energy
}
std::cout << robot.info().system_version << ' '
          << fabot::Robot::sdk_version() << '\n';
```

Field details are in [Core Types and Enums](./types.md).

:::note has_adapter is not usability
`has_adapter` ignores `enabled` / `required` and ignores lifecycle. To know whether you can use a capability, read `proxy.health().is_usable` — it requires lifecycle `Active` and health `Normal` or `Degraded`.
:::

## See Also

- [Robot Configuration (Configuration)](./configuration.md): `RobotConfig` / `SlotBinding` and motion/camera forwarding
- [Scenarios](./scenarios.md): versioned scenario library and two-phase confirmed deployments
- [Manager](./manager.md): supervisor summary, online sessions, unit and whole-deployment control
- [Core Types](../usage/basics/commands-operations.md): `Result`, Operations, Channels and timeouts
- [Core Types and Enums](./types.md): fields of `RobotState`, `RobotStatus` and `RobotFaults`
- [Frames](./frames.md): what `frames()` offers
- [Platform Services](../usage/configuration/services.md): `services()` / `skills()` / `strategies()`
