---
title: "Whole Robot: E-stop and Fault Events"
status: draft
owner: fabot-core
updated: 2026-12-16
---

# Whole Robot: E-stop and Fault Events

Robot-wide entries live on `fabot::Robot`: `estop()`, `events()`, `status()`, `faults()`. The full table is in [The Robot Facade](../reference/robot.md).

## Reading robot state

```cpp
#include <fabot/robot.hpp>

#include <iostream>
#include <utility>

int main()
{
    auto result = fabot::Robot::connect("127.0.0.1", 7557).get();
    if (!result) {
        std::cerr << result.error().message << '\n';
        return 1;
    }
    auto robot = std::move(result.value());
    robot.wait_ready();

    const auto status = robot.status();
    std::cout << "mode=" << static_cast<int>(status.mode)
              << " health=" << static_cast<int>(status.health) << '\n';

    for (const auto& reason : status.root_causes) {
        std::cout << "root cause 0x" << std::hex << reason.code
                  << " from " << reason.source << '\n';
    }

    robot.close();
    return 0;
}
```

## Engaging and releasing the e-stop

The latch accounts per source: `engage` registers one source and `release` withdraws the same one. While other sources remain, the latch stays asserted.

```cpp
const auto engaged = robot.estop().engage("maintenance", "my_app");
std::cout << "asserted=" << std::boolalpha << engaged.asserted << '\n';

// …once the site work is done, withdraw this application's source
const auto released = robot.estop().release("maintenance", "my_app");
std::cout << "asserted=" << std::boolalpha << released.asserted << '\n';
```

`active_sources` lists the sources still held, which is how you tell whether yours is the one to release.

## Subscribing to state and fault changes

Robot-state changes are manager events, reached through the typed entries on `events()`:

```cpp
auto token = robot.events().robot_state_changed().subscribe(
    [](fabot::client::Result<fabot::client::RobotStateChangedEvent> event) {
        if (!event) {
            return;
        }
        const auto& state = event.value().robot_state;
        // The callback runs on the SDK I/O thread: keep it lightweight
        (void)state;
    });
```

The catch: **never call synchronous APIs inside a callback** — that throws `std::logic_error`. Hand blocking work to your own thread.

## See also

- [The Robot Facade](../reference/robot.md): the robot-wide entry table
- [Status, Faults & Lifecycle](../usage/data/status-faults.md): concepts and fields
- [Events and Data Channels](../usage/data/events-channels.md): the subscription model
