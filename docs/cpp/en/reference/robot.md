---
title: The Robot Facade
status: draft
description: The complete fabot::Robot interface — connect overloads including per-slot mixed mock, from_backend and mock, the 23 slot accessors, the estop / logs / metrics / events / configuration / connection entries, plus status, info, faults, the model, frame alignment, the scenario library, the supervisor, self-check and wait_ready.
owner: fabot-core
updated: 2026-12-24
---

# The Robot Facade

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
| `services()` / `environments()` / `skills()` / `strategies()` | Platform entries | `strategies().recovery_strategy()` is the strategy entry — see [Skills, Services and Typed Configuration](./services/index.md) |
| `frames()` | Frames | Returns `fabot::FrameSystem&` — see [Frames](./frames.md) |
| `align()` | Frame-alignment session | Returns `fabot::AlignSession&` — see [Domain entries](#align) |
| `urdf()` | Model | Returns `UrdfClient` — see [Domain entries](#urdf) |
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
| `service_state_changed()` | `fabot.service.state_changed` |
| `faults_changed()` | `fabot.faults.changed` |
| `reset_pressed()` | `fabot.reset.pressed`, a long press of the robot-wide reset button |
| `sdk_connected()` | `fabot.sdk.connected` |
| `sdk_disconnected()` | `fabot.sdk.disconnected` |

The entries from `estop_changed()` downward return typed event streams, each with `subscribe(callback)` delivering `Result<TypedEvent>`. `reset_pressed()` delivers `fabot::client::ResetPressedEvent`: `header` plus `reset_pressed.chip` (`std::string`) and `reset_pressed.line` (`std::uint32_t`).

`sdk_connected()` delivers `Result<fabot::client::SdkConnectedEvent>`; the payload is `sdk_connected`. `SdkConnected` carries the identity fields plus `manager_instance_id` (`std::string`) and `revision` (`std::uint64_t`). `sdk_disconnected()` delivers `SdkDisconnected`, which adds `reason` (`std::string`), `last_seen_at_us` (`std::uint64_t`) and `duration_ms` (`std::uint64_t`). The identity fields match a session row from `sdk_sessions()`; see [manager](#manager).

### strategies

`strategies().recovery_strategy()` returns the recovery-strategy handle. This page only shows how to reach it — see [Skills, Services and Typed Configuration](./services/index.md).

### urdf

`urdf()` returns a `UrdfClient`. `load()` loads the current robot model on demand and returns a `UrdfModel`: `xml` (a `std::string` member), `read_asset(uri)` (`std::vector<std::uint8_t>`), and `export_to(directory)` (writes into a new or empty directory and returns the path of `robot.urdf`). The model also exposes `hash` and `asset_paths`. The manifest and chunked reads are also on `robot.services().urdf()` as `get_manifest()` / `read_resource()` — see [URDF Service](./services/urdf.md).

### align

`align()` returns `fabot::AlignSession&`, the frame-alignment session. View semantics are in [Frame Alignment](./skills/frame_align.md). The main methods are:

| Method | Meaning |
|--------|---------|
| `views(refresh = false)` | `std::vector<AlignViewRecipe>` |
| `capture(view_id = {}, wait_for_fresh = true, timeout = 2000ms)` | Returns `AlignedBundle`; an overload takes `AlignCaptureOptions` |
| `bundles(view_id, on_bundle, period = 30ms)` | Continuous output; an overload takes only the callback |
| `read_stream(slot, stream, pod, meta = nullptr)` | Template; writes one read into `pod` and returns `align::ReadStatus` |
| `wait_anchor(slot, timeout = 5000ms, stream = "color")` | Wait until that slot publishes a new anchor frame; returns `bool`. Timeout is milliseconds |
| `snapshot(view_id = {}, max_tensor_bytes = 0, max_image_width = 0)` | Returns `AlignedBundle` |
| `diagnostics(view_id = {})` | Returns `std::vector<AlignViewDiagnostics>` |
| `reset_diagnostics(view_id = {})` | Returns `bool` |

The old name `capture_aligned` is now `capture`. Matching skill-side renames are in [Frame Alignment](./skills/frame_align.md).

### scenarios

`scenarios()` returns `Robot::Scenarios`. Timeouts are `std::chrono::milliseconds`; an empty timeout uses the client default. These calls fail on a mock connection.

| Method | Returns | Meaning |
|--------|---------|---------|
| `list(timeout)` | `Library` | Scenes and templates |
| `inventory(timeout)` | `Inventory` | Current modules and candidates |
| `module_config(key, adapter, timeout)` | `Values` | Config for one module key |
| `catalog(timeout)` | `Catalog` | Switches, fields, features and dependencies |
| `current(timeout)` | `State` | Current deployment state |
| `get_template(id, timeout)` | `Scene` | Read a template |
| `create_from_template(id, name, timeout)` | `Scene` | Create a scene from a template |
| `get(scene, timeout)` | `Scene` | Read a scene by `Reference` (`id` / `version`) |
| `save(scene, timeout)` | `Scene` | Save a scene |
| `erase(scene, timeout)` | `std::uint64_t` | Delete a scene and return the revision. Matches Python `delete` |
| `preview(scene, timeout)` | `Plan` | Preview a scene deploy |
| `preview_system(current, values, modules, immediate, timeout)` | `Plan` | Preview a direct system edit |
| `preview_restore(timeout)` | `Plan` | Preview a restore |
| `apply(plan, request_id, timeout, confirm_empty)` | `Receipt` | Confirm a preview plan |
| `result(request_id, timeout)` | `Receipt` | Fetch the receipt for a request id |

`Library` holds `generation`, `scenes` and `templates`. `Scene` holds `id` / `version` / `name` / `values` / `inherited`, plus optional `base` / `modules` and `template_id`. `Plan` holds `token`, `conflicts`, `blocked`, `confirm_empty` and related fields. `Receipt` holds `request_id`, `revision`, and optional `scene` and `runtime`.

### manager

`manager()` queries supervised-unit status and can start or stop a unit or the whole deployment. Integrations usually read status first.

| Method | Returns | Meaning |
|--------|---------|---------|
| `snapshot(timeout = {})` | `fabot::client::ManagerSnapshot` | Supervisor summary |
| `sdk_sessions(timeout = {})` | `fabot::client::SdkSessions` | SDK sessions currently online |
| `status(unit_id)` | `Result<fabot::client::ManagerUnitState>` | Observed state of one unit |
| `start` / `stop` / `restart` / `reload(unit_id)` | `Result<void>` | Control that unit |
| `start()` / `stop()` / `restart()` | `Scenarios::Receipt` | Control the whole deployment; `RuntimeOptions` overloads exist |
| `reprobe(unit_id)` | `Result<bool>` | Probe again; the value is whether the unit is ready |
| `runtime(timeout)` | `Scenarios::RuntimeState` | Whole-deployment runtime state |
| `apply_and_start(plan, request_id, timeout, confirm_empty)` | `Scenarios::Receipt` | Confirm a scene preview and start |
| `result(request_id, timeout)` | `Scenarios::Receipt` | Fetch the receipt for a request id |

`ManagerSnapshot` carries `manager_instance_id`, `estop_asserted`, `estop_revision`, `active_estop_sources`, `registered_nodes`, `registered_instances` and `pending_nodes`. `ManagerUnitState` carries `observed` (`ManagerUnitPhase`: `Unknown` / `Starting` / `Ready` / `Stopping` / `Stopped` / `Failed`), `desired_running` (`bool`) and `pid` (`std::int32_t`).

`sdk_sessions(timeout)` uses the `ClientOptions` `resolve_timeout` when `timeout` is `0`. The call blocks and must not run on an event-callback thread. Failure throws `fabot::client::SdkError`. `SdkSessions` members are `manager_instance_id`, `revision`, `sampled_at_us`, `capacity`, `sessions` and `self_session_id` (`std::optional<std::string>`, this client's `session_id`, empty when this client is absent). Beyond the identity fields, `SdkSession` has `client_ip` (`std::optional<std::string>`), `last_seen_at_us` (`std::uint64_t`) and `lease_remaining_ms` (`std::uint32_t`). The identity fields are `session_id`, `client_instance_id`, `client_id`, `sdk_version`, `sdk_language`, `runtime`, `client_type`, `app_name`, `app_version`, `transport`, `ip_source`, `endpoint` and `connected_at_us`. `app_name` and `app_version` are `std::optional<std::string>`. `self_session_id` is the row whose `client_instance_id` matches this client.

The observability store snapshot is not on `Robot`. Use `robot.services().obs_collector().get_store(timeout = 10000ms)`, which returns `fabot::obs_collector::ObsStore`. Fields are in [Logs, Metrics & Observability](../usage/diagnostics/observability.md).

### configuration

| Method | Meaning |
|--------|---------|
| `get()` | Read the whole-robot config as `RobotConfig` |
| `apply(patch)` | Apply the change. Fails when `patch` carries a read `revision` that no longer matches |
| `motion().plan` / `settings` / `stage` / `apply` | Motion settings, forwarded to `services().host()` `motion_plan` / `motion_settings` / `motion_stage` / `motion_apply` |
| `camera().orbbec_launch_files` | Orbbec launch-file lookup, forwarded to `services().host().orbbec_launch_files` |

Call `get()`, edit, then `apply(patch)`. `RobotConfig` carries its own `revision`. Typed domain edits are in [Configuration](../examples/configuration.md).

`motion()` and `camera()` forward their arguments to the host service, so either spelling is the same host call:

| Configuration entry | Forwards to |
|---------------------|-------------|
| `configuration().motion().plan(...)` | `services().host().motion_plan(...)` |
| `configuration().motion().settings(...)` | `services().host().motion_settings(...)` |
| `configuration().motion().stage(...)` | `services().host().motion_stage(...)` |
| `configuration().motion().apply(...)` | `services().host().motion_apply(...)` |
| `configuration().camera().orbbec_launch_files(...)` | `services().host().orbbec_launch_files(...)` |

Motion settings can be prepared and committed here while the motion side is stopped. The camera entry lists Orbbec launch files before a camera slot is bound. Signatures, default timeouts and the `HostMotion*` fields are on [Host Service](./services/host.md). The calls you usually want:

```cpp
auto plan = robot.configuration().motion().plan();          // HostMotionPlan, 5000 ms
auto settings = robot.configuration().motion().settings();  // HostMotionSettings, 5000 ms
auto applied = robot.configuration().motion().apply(
    manager_instance_id, revision, stage_id);               // HostMotionApplied, 20000 ms
auto files = robot.configuration().camera().orbbec_launch_files();
```

The field overload of `stage` is `stage(manager_instance_id, revision, fields, stage_id = "", profile_json = "", timeout = 10000ms)` and returns `HostMotionSettings`. The convenience overload of `orbbec_launch_files()` returns `std::vector<std::unique_ptr<fabot::host_service::HostOrbbecLaunchFile>>` with a 5000 ms default; each item has `path` and `camera_name`. The host service also has request-object overloads, and those are forwarded too.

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

`RobotInfo::capabilities` maps to `CapabilityInfo` (`type` and `identity`). `Nameplate` always has `version` / `id` / `manufacturer` / `model` / `serial`; the other nameplate fields are `std::optional`. `UrdfInfo` is an optional `path` plus `hash`; `XacroInfo` is `path`; `MeshInfo` is `dirs`.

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

## See also

- [Core Types](../usage/basics/commands-operations.md): `Result`, Operations, Channels and timeouts
- [Core Types and Enums](./types.md): fields of `RobotState`, `RobotStatus` and `RobotFaults`
- [Frames](./frames.md): what `frames()` offers
- [Skills, Services and Typed Configuration](../usage/configuration/services.md): `services()` / `skills()` / `strategies()`
