---
title: Your First C++ Program
status: draft
description: A from-scratch C++ walkthrough with the fabot SDK — create a CMake project, smoke-test with Robot::mock(), connect with Robot::connect, wait for slots, read robot state and call a capability.
owner: fabot-core
updated: 2026-12-31
---

# Your First C++ Program

This tutorial has four steps: create the project, verify it with a mock, connect to a robot and read whole-robot state, then call one capability. For a side-by-side with Python, see [Differences from Python](../usage/testing/migration.md).

## Prerequisites

- The C++ SDK is installed and `find_package(fabot_sdk)` resolves — see [Installing the C++ SDK](./install.md).
- The robot control-plane endpoint is reachable (IP + port, default 7557). The first three steps also work without a robot.
- A C++17 compiler and CMake ≥ 3.24.

## Step 1: Create the project

```console
$ mkdir hello-fabot && cd hello-fabot
```

`CMakeLists.txt`:

```cmake
cmake_minimum_required(VERSION 3.24)
project(hello_fabot LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(fabot_sdk REQUIRED)

add_executable(hello_fabot main.cpp)
target_link_libraries(hello_fabot PRIVATE fabot_sdk::fabot_sdk)
```

## Step 2: Smoke-test with a mock

Confirm the toolchain and the SDK before involving a robot. `Robot::mock()` opens no transport; every call returns a shell value.

```cpp
#include <fabot/robot.hpp>

#include <iostream>

int main()
{
    auto robot = fabot::Robot::mock();
    std::cout << "sdk version: " << fabot::Robot::sdk_version() << '\n';
    std::cout << "voice adapter: " << std::boolalpha
              << robot.has_adapter("voice") << '\n';
    robot.close();
    return 0;
}
```

```console
$ cmake -S . -B build
$ cmake --build build
$ ./build/hello_fabot
```

Expected output looks like:

```console
sdk version: 1.2.0-alpha.5
voice adapter: true
```

The version string comes from the generated `<fabot/version.hpp>`, so it should match your archive's version.

## Step 3: Connect to the robot

`Robot::connect` is **asynchronous**: it returns `fabot::client::Future<Robot>`, which is `std::future<Result<Robot>>`. Call `.get()` for the result, then check whether the `Result` holds a value. This is the most visible difference from Python, where `connect` returns a `Robot` directly and raises on failure.

```cpp
#include <fabot/robot.hpp>

#include <iostream>

int main()
{
    // Swap 127.0.0.1 for the robot's address when the control plane is elsewhere.
    auto future = fabot::Robot::connect("127.0.0.1", 7557);
    auto result = future.get();
    if (!result) {
        std::cerr << "connect failed: " << result.error().message << '\n';
        return 1;
    }

    auto robot = std::move(result.value());
    robot.wait_ready();                       // wait for bound, essential slots

    const auto status = robot.status();
    std::cout << "system: " << robot.info().system_version << '\n';
    std::cout << "sdk: " << fabot::Robot::sdk_version() << '\n';
    std::cout << "mode: " << static_cast<int>(status.mode)
              << " health: " << static_cast<int>(status.health) << '\n';

    robot.close();
    return 0;
}
```

`RobotMode` and `HealthState` are `enum class`, so streaming them prints integers. To print names, add a small `switch` on your side:

```cpp
const char* mode_name(fabot::client::RobotMode mode)
{
    switch (mode) {
    case fabot::client::RobotMode::Idle:     return "Idle";
    case fabot::client::RobotMode::Running:  return "Running";
    case fabot::client::RobotMode::Estopped: return "Estopped";
    case fabot::client::RobotMode::Unknown:  break;
    }
    return "Unknown";
}
```

Expected output (values follow the live state):

```console
system: 1.2.0-alpha.5
sdk: 1.2.0-alpha.5
mode: 1 health: 1
```

`wait_ready()` waits only for slots that are enabled, marked essential and bound to an adapter; capabilities that are not installed are skipped. If this step fails, go straight to [Troubleshooting](../../python/troubleshooting.md).

## Step 4: Call a capability

Slot proxies are synchronous — just call them. This one writes a line on the face screen:

```cpp
if (robot.has_adapter("screen")) {
    const auto applied = robot.screen().show_text("Hello, fabot!");
    if (applied.outcome != nullptr) {
        std::cout << "screen write ok=" << std::boolalpha
                  << applied.outcome->success
                  << " msg=" << applied.outcome->status_message << '\n';
    }
}
```

`has_adapter` only means the slot is placed and has a non-empty adapter id; it does not mean the capability is ready. Use `health()` for that:

```cpp
const auto health = robot.screen().health();
if (health.is_usable) {
    // lifecycle ACTIVE and health NORMAL or DEGRADED
}
```

Long-running work (motion, navigation) returns an Operation handle instead of a value — see [Core Types: Result, Operation and Channel](../usage/basics/commands-operations.md).

## Complete skeleton

Everything above, combined into one runnable program:

```cpp
#include <fabot/robot.hpp>

#include <iostream>
#include <utility>

int main()
{
    auto future = fabot::Robot::connect("127.0.0.1", 7557);
    auto result = future.get();
    if (!result) {
        std::cerr << "connect failed: " << result.error().message << '\n';
        return 1;
    }

    auto robot = std::move(result.value());
    robot.wait_ready();

    const auto status = robot.status();
    std::cout << "system: " << robot.info().system_version << '\n';
    std::cout << "sdk: " << fabot::Robot::sdk_version() << '\n';
    std::cout << "mode: " << static_cast<int>(status.mode)
              << " health: " << static_cast<int>(status.health) << '\n';

    if (robot.has_adapter("screen")) {
        robot.screen().show_text("Hello, fabot!");
    }

    robot.close();
    return 0;
}
```

:::warning Do not call sync APIs on the SDK's I/O thread
Event and channel callbacks run on the client's I/O thread; calling any synchronous proxy there throws `std::logic_error`. Keep callbacks lightweight and move blocking calls onto your own thread.
:::

## Next steps

- [C++ API Reference](../index.md): the Robot facade, core types and every capability module
- [Core Types: Result, Operation and Channel](../usage/basics/commands-operations.md): the error model and long-running work
- [Mock](../examples/mock.md): inject hooks and run the full flow offline
- [Differences from Python](../usage/testing/migration.md): the method-by-method comparison
