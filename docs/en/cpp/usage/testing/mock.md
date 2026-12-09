---
title: Mock
status: draft
description: Develop offline with Robot::mock() — the MockRobot typed accessors, per-module on_<method> hooks, MockBackend command / operation / subscribe injection, and pushing channel frames and events.
owner: fabot-core
updated: 2026-12-09
---

# Mock

`fabot::Robot::mock()` returns a `MockRobot` and opens no transport. It registers the same slot set as a real robot, with default stubs for every command and operation, so the full call chain runs without hardware.

Headers: `<fabot/robot.hpp>`, `fabot_client_cpp/mock_backend.hpp`, and each module's `<id>_mock_proxy.hpp`.

## Basic use

```cpp
#include <fabot/robot.hpp>

auto robot = fabot::Robot::mock();     // returns MockRobot
std::cout << robot.has_adapter("voice") << '\n';
robot.close();
```

Default return values are the default-constructed value of each type. To get meaningful responses, install hooks.

## MockRobot's typed accessors

`MockRobot` derives from `Robot`, and the same-named accessors return mock variants:

```cpp
auto robot = fabot::Robot::mock();
robot.left_arm();      // fabot::arm::ArmMockProxy&
robot.head_camera();   // fabot::camera::CameraMockProxy&
robot.voice();         // fabot::voice::VoiceMockProxy&
```

The slot set matches a real robot: `body`, both `arm`s, `arms`, both `hand`s, both `gripper`s, `head`, `chassis`, `power_1` / `power_2`, `io`, `motion`, `teleop`, five `camera`s, `screen`, `light`, `voice`, `lift`.

## Per-module hooks

Each capability module has a `<Cap>ProxyMockHooks` struct whose fields are `std::function`s named after the commands with an `on_` prefix, taking the wire-order argument list. For the arm:

```cpp
robot.left_arm().on_get_joint([] {
    fabot::types::JointState state;
    state.positions = {0.0, -0.5, 0.0, -1.2, 0.0, 1.0, 0.0};
    return state;
});

robot.left_arm().on_set_joint_velocity_limit([](./double value) {
    return value;                       // echo back
});

robot.left_arm().on_move_joint(
    [](./const fabot::types::JointPositions& target,
       double duration, double velocity, double acceleration,
       fabot::types::TimingMode mode,
       double position_tolerance, double wait_timeout, double jerk) {
        fabot::types::Outcome outcome;
        outcome.success = true;
        outcome.status_message = "mock move";
        return outcome;
    });
```

A hook name is `on_` plus the proxy method name, with the wire-order arguments (for motion:
`target, duration, velocity, acceleration, mode, position_tolerance, wait_timeout, jerk`).
Calling a hook setter on a real-robot proxy throws `std::logic_error{"mock hooks require Robot::mock()"}`.

An unset hook returns a default-constructed value; it does not fail.

## Channels

By default a mock has **no** channel subscribe stub — opening a channel fails with `"... is not stubbed"`. To exercise a stream, inject through `MockBackend` and build the robot with `Robot::from_backend`:

```cpp
#include <fabot/robot.hpp>
#include <fabot_client_cpp/mock_backend.hpp>

auto backend = std::make_shared<fabot::client::MockBackend>();
backend->set_manager_connected(true);
backend->set_subscribe_handler(
    "left_arm", "joint",
    [](./const fabot::client::SubscribeOptions&) {
        fabot::client::ChannelDescriptor descriptor;
        descriptor.channel_id = "left_arm.joint";
        return fabot::client::Result<fabot::client::ChannelDescriptor>{descriptor};
    });
auto robot = fabot::Robot::from_backend(backend);
```

`ResolvedSlot` carries only `plane_id`, `instance_id` and `registry_revision`.

| Method | Purpose |
|--------|---------|
| `set_resolved(slot_id, ResolvedSlot)` | Override a slot's resolution |
| `set_command_handler(slot_or_cap, method, handler)` | Intercept a command |
| `set_operation_handler(slot_or_cap, method, handler)` | Intercept an operation |
| `set_subscribe_handler(slot_or_cap, channel, handler)` | Intercept a channel subscribe |
| `push_frame(channel_id, ChannelFrame)` | Deliver one frame |
| `push_event(event)` | Deliver one event |
| `push_log(record)` | Deliver one log record |
| `push_metric(record)` | Deliver one metric |
| `set_version(version)` | Set what `robot.version()` returns |
| `set_obs_store(store)` | Set what `robot.obs().store()` returns |
| `set_manager_connected(bool)` | Set the connection state |

A command or operation with no matching handler fails, with a message containing `is not stubbed`. An operation stub whose returned snapshot still has `state == Unknown` is stored as `Succeeded`.

## Overriding robot-wide queries

`MockBackend::set_version("1.2.0-dev.16")` makes `robot.version()` return that value; `set_obs_store(...)` makes `robot.obs().store()` return a prepared snapshot (without it that query fails).

Connection state comes from `connection()`:

```cpp
std::cout << robot.connection().connected() << '\n';   // true by default under mock
```

## Typical uses

| Scenario | Approach |
|----------|----------|
| Verify call orchestration in a unit test | Install `on_<method>` hooks, assert return values and arguments |
| Exercise stream handling | `MockBackend::set_subscribe_handler` + `push_frame` |
| Exercise a state machine reacting to events | `MockBackend::push_event` |
| Verify log / metric reporting | `push_log` / `push_metric`, or read the `emitted_*` accessors back |

## See also

- [Differences from Python](./migration.md): how mocking differs across the two SDKs
- [Core Types](../basics/commands-operations.md): normal Operation and Channel usage
- [The Robot Facade](../../reference/robot.md): where `Robot::mock()` sits among the entries
