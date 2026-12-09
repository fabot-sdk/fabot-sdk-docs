---
title: The Robot Facade
status: draft
description: The complete fabot::Robot interface — both connect overloads, from_backend and mock, the 24 slot accessors, the estop / logs / metrics / events / configuration / connection entries, plus robot-wide state, faults, self-check and wait_ready.
owner: fabot-core
updated: 2026-12-09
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
| `from_backend(backend, options)` | static, `Robot` | Build from a custom backend, synchronous |
| `mock()` | static, `MockRobot` | Offline mock; opens no transport — see [Mock](../examples/mock.md) |
| `sdk_version()` | static, `std::string` | Product version from `<fabot/version.hpp>` |
| `<slot>()` | 24 slot accessors | Return a proxy reference; see the table below |
| `estop()` / `logs()` / `metrics()` / `obs()` / `events()` | Robot-wide domain entries | See [Domain entries](#domain-entries) |
| `configuration()` / `typed_configuration()` / `connection()` | Config and connection | See [Domain entries](#domain-entries) |
| `services()` / `environments()` / `skills()` / `strategies()` | Platform entries | See [Skills, Services and Typed Configuration](../usage/configuration/services.md) |
| `frames()` | Frames | Returns `fabot::client::FrameSystem&` — see [Frames](./frames.md) |
| `state()` | Command | Whole-robot `RobotState` |
| `status()` | Command | Aggregated status bags `RobotStatus` |
| `faults()` | Command | Per-slot aggregated `RobotFaults` |
| `version()` | Command | Robot-side platform version |
| `freeze(reason, code, source, attrs)` | Command | Freeze the observability flight recorder |
| `ping(payload, count, timeout)` | Command | Runtime round-trip latency, 1000 ms by default |
| `self_check(timeout)` | Command | Run IBIT across usable slots in spec order |
| `has_adapter(slot_id)` | Command | Whether the slot is placed with a non-empty adapter id |
| `wait_ready(slots)` | Command | Wait for enabled, essential, bound slots |
| `close()` | — | Close subscriptions and the transport |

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
| Teleop | `teleop()` | `fabot::teleop::TeleopProxy&` |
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
| `state()` | Current `EstopState` |
| `is_asserted()` | Whether the latch is currently asserted |

The latch accounts per source: `release` withdraws the `source` you name, and an empty `source` is a distinct record from a named one. `active_sources` lists the sources still held.

### logs

| Method | Meaning |
|--------|---------|
| `subscribe(callback, min_level, slot)` | Live logs; `min_level` is an inclusive floor, `Info` by default |
| `history(min_level, slot, unit, limit)` | Tail of the collector's persisted logs; `limit` defaults to 200 |
| `emit(...)` | Report a `LogRecord`, a batch of records, or a plain message |
| `debug` / `info` / `warn` / `error(message, action)` | Level-shortcut emitters; `action` defaults to `"custom"` |
| `freeze(reason, code, source, attrs)` | Same as `Robot::freeze` |

### metrics

| Method | Meaning |
|--------|---------|
| `subscribe(callback, name, unit)` | Subscribe to the metric stream |
| `snapshot()` | The SDK's own counters as `SdkMetricSnapshot` |
| `records()` | Project that snapshot into `MetricRecord`s |
| `emit(...)` / `gauge` / `counter` / `histogram` | Report custom metrics |

### obs

| Method | Meaning |
|--------|---------|
| `store(timeout)` | Read the collector's on-disk state: quota, directory usage, freeze files |

Read-only; times out when the collector is not running.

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

The last six return typed event-stream objects, each with `subscribe(callback)` delivering `Result<TypedEvent>`.

### configuration

| Method | Meaning |
|--------|---------|
| `get_config()` | Read the whole-robot config as `ConfigState` |
| `apply_config(expected_revision, config)` | CAS apply; fails when the revision has moved |

This is the untyped entry: YAML text in, YAML text out. For typed config see [Skills, Services and Typed Configuration](../usage/configuration/services.md).

### connection

| Method | Meaning |
|--------|---------|
| `is_connected()` | Whether the connection is up |
| `connected()` | Alias of the above |
| `subscribe(callback)` | Connection-state changes, delivering `ConnectionState` |

## Robot-wide queries

| Method | Returns | Meaning |
|--------|---------|---------|
| `state()` | `fabot::client::RobotState` | Two axes — `mode` and `health` — plus `root_causes` and `domains` |
| `status()` | `RobotStatus` | Aggregated status bags for power, five cameras, screen, voice and lift |
| `faults()` | `RobotFaults` | Faults aggregated per slot |
| `version()` | `std::string` | Robot-side platform version |
| `ping(...)` | `PingReport` | RTT statistics (min / max / mean / p50 / p99) |
| `self_check(timeout)` | `RobotSelfCheck` | One IBIT per usable slot, in spec order |
| `has_adapter(slot_id)` | `bool` | Placed with a non-empty adapter id only |
| `wait_ready(slots)` | `void` | With explicit `slots`, wait for those only |
| `close()` | `void` | Close subscriptions, reset proxies, publish the disconnect and close the transport |

Field details are in [Core Types and Enums](./types.md).

:::note has_adapter is not usability
`has_adapter` ignores `enabled` / `required` and ignores lifecycle. To know whether you can use a capability, read `proxy.health().is_usable` — it requires lifecycle `Active` and health `Normal` or `Degraded`.
:::

## See also

- [Core Types](../usage/basics/commands-operations.md): `Result`, Operations, Channels and timeouts
- [Core Types and Enums](./types.md): fields of `RobotState`, `RobotStatus` and `RobotFaults`
- [Frames](./frames.md): what `frames()` offers
- [Skills, Services and Typed Configuration](../usage/configuration/services.md): `services()` / `skills()` / `typed_configuration()`
