---
title: Mock Example
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Mock Example

`Robot::mock()` opens no transport and is meant for offline work. Command hooks go through `on_<method>`; channels need a `MockBackend` injection.

> This page pairs with the [Python example](../usage/testing/mock.md). The full API table is in [Mock Example](../usage/testing/mock.md).

## Minimal mock

```cpp
#include <fabot/robot.hpp>

int main()
{
    auto robot = fabot::Robot::mock();
    std::cout << "sdk " << fabot::Robot::sdk_version() << '\n';
    std::cout << std::boolalpha << robot.has_adapter("voice") << '\n';
    robot.close();
}
```

## Inject command returns

```cpp
auto robot = fabot::Robot::mock();

robot.left_arm().on_get_joint([] {
    fabot::types::JointState state;
    state.positions = {0.0, -0.5, 0.0, -1.2, 0.0, 1.0, 0.0};
    return state;
});

const auto joints = robot.left_arm().get_joint();
```

## Inject a motion result

```cpp
robot.left_arm().on_move_joint(
    [](const fabot::types::JointPositions& target,
       double duration, double velocity, double acceleration,
       fabot::types::TimingMode mode,
       double position_tolerance, double wait_timeout, double jerk) {
        fabot::types::Outcome outcome;
        outcome.success = true;
        outcome.status_message = "mock move";
        return outcome;
    });

fabot::arm::JointMove req;
req.target = std::make_unique<fabot::types::JointPositions>();
auto op = robot.left_arm().move_joint(req);
```

## Inject channels and events

A mock has no channel stub by default. To exercise a stream, use `MockBackend` with `from_backend`:

```cpp
#include <fabot_client_cpp/mock_backend.hpp>

auto backend = std::make_shared<fabot::client::MockBackend>();
backend->set_manager_connected(true);
backend->set_subscribe_handler(
    "left_arm", "joint",
    [](const fabot::client::SubscribeOptions&) {
        fabot::client::ChannelDescriptor d;
        d.channel_id = "left_arm.joint";
        return fabot::client::Result<fabot::client::ChannelDescriptor>{d};
    });
auto robot2 = fabot::Robot::from_backend(backend);
```

## Set the system version

```cpp
backend->set_version("1.2.0-alpha.5");
```

`set_version` stores the product version. `robot.info().system_version` then returns that string. The default is `"0.0.0"`.

## Mixing live slots with a local mock

The `connect` overload that takes `MockSlots` returns `MockRobot`. Listed slots use local hooks; every other slot stays on the live robot.

```cpp
auto future = fabot::Robot::connect(
    "127.0.0.1", 7557, {}, {}, fabot::MockSlots{"right_gripper"});
auto robot = std::move(future.get().value());
robot.right_gripper().on_get_opening([] { return 0.25; });
const double mocked = robot.right_gripper().get_opening();
const double live = robot.left_gripper().get_opening();
```

Calling `on_*` on a slot that was not listed throws `std::logic_error`. Calling a listed slot before its hook is registered throws `SdkError`. The rules are in [Mock](../usage/testing/mock.md).

## See also

- [Mock](../usage/testing/mock.md): the MockBackend injection surface
- [The Robot Facade](../reference/robot.md): `mock()` and `from_backend`
