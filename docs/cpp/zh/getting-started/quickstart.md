---
title: 第一个 C++ 程序
status: draft
description: 用 C++ SDK 从零跑通一个程序：建 CMake 工程、用 Robot::mock() 离线冒烟、Robot::connect 连接机器人、wait_ready 等槽位、读整机状态并调用一个能力。
owner: fabot-core
updated: 2026-12-31
---

# 第一个 C++ 程序

本教程分四步：先建工程，用 Mock 确认能编译能跑通，再连真机取整机状态，最后调用一个能力。C++ 与 Python 的用法对照见 [与 Python 的差异](../usage/testing/migration.md)。

## 前置条件

- 已安装 C++ SDK 并能 `find_package(fabot_sdk)`，见 [安装 C++ SDK](./install.md)。
- 网络可达机器人控制面端点（IP + 端口，默认 7557）。没有机器人也可以完成前三步。
- 编译器支持 C++17，CMake ≥ 3.24。

## 第一步：建工程

```console
$ mkdir hello-fabot && cd hello-fabot
```

`CMakeLists.txt`：

```cmake
cmake_minimum_required(VERSION 3.24)
project(hello_fabot LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(fabot_sdk REQUIRED)

add_executable(hello_fabot main.cpp)
target_link_libraries(hello_fabot PRIVATE fabot_sdk::fabot_sdk)
```

## 第二步：Mock 冒烟

先不连机器人，确认工具链和 SDK 都通了。`Robot::mock()` 不打开任何传输，所有调用都返回空壳值。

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

预期形如：

```console
sdk version: 1.2.0-alpha.5
voice adapter: true
```

版本字符串取的是随包生成的 `<fabot/version.hpp>`，所以它应该与你的发行包版本号一致。

## 第三步：连接机器人

`Robot::connect` 是**异步**的，返回 `fabot::client::Future<Robot>`（即 `std::future<Result<Robot>>`）；用 `.get()` 取结果，再检查 `Result` 是否成功。这是 C++ 与 Python 最直观的一处差别：Python 直接返回 `Robot` 并抛异常，C++ 在连接这一层把错误放在 `Result` 里。

```cpp
#include <fabot/robot.hpp>

#include <iostream>

int main()
{
    // 控制面在另一台主机时换成它的地址；端口默认 7557
    auto future = fabot::Robot::connect("127.0.0.1", 7557);
    auto result = future.get();
    if (!result) {
        std::cerr << "connect failed: " << result.error().message << '\n';
        return 1;
    }

    auto robot = std::move(result.value());
    robot.wait_ready();                       // 等待已绑定且必需的槽位就绪

    const auto status = robot.status();
    std::cout << "system: " << robot.info().system_version << '\n';
    std::cout << "sdk: " << fabot::Robot::sdk_version() << '\n';
    std::cout << "mode: " << static_cast<int>(status.mode)
              << " health: " << static_cast<int>(status.health) << '\n';

    robot.close();
    return 0;
}
```

`RobotMode` / `HealthState` 都是 `enum class`，直接输出会打成整数，所以这里显式转成 `int`。要名字的话，在应用侧写一个 `switch` 即可：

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

预期输出（值随现场状态变化）：

```console
system: 1.2.0-alpha.5
sdk: 1.2.0-alpha.5
mode: 1 health: 1
```

`wait_ready()` 只等「已启用、标记为必需、且已绑定适配器」的槽位，未装的能力会被跳过。这一步失败请直接看 [故障排除](../../python/troubleshooting.md)。

## 第四步：调用一个能力

槽位 proxy 都是同步的，直接调用即可。下面在面屏上显示一行字：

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

`has_adapter` 只表示该槽位已放置且适配器 id 非空，不代表能力已就绪；要判断是否可用，用 `health()`：

```cpp
const auto health = robot.screen().health();
if (health.is_usable) {
    // 生命周期 ACTIVE 且健康为 NORMAL / DEGRADED
}
```

长时任务（运动、导航）返回的是 Operation 句柄，用法见 [核心类型：Result、Operation 与 Channel](../usage/basics/commands-operations.md)。

## 完整骨架

把上面几段合起来的最小可运行程序：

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

:::warning 不要在 SDK 的 I/O 线程里调用同步接口
事件与通道回调运行在客户端的 I/O 线程上，在那里调用任何同步 proxy 都会抛 `std::logic_error`。回调里只做轻量处理，把阻塞调用放到自己的线程。
:::

## 下一步

- [C++ API 参考](../index.md)：Robot 门面、核心类型与全部能力模块
- [核心类型：Result、Operation 与 Channel](../usage/basics/commands-operations.md)：错误模型与长时任务
- [Mock](../examples/mock.md)：注入钩子，离线跑通完整流程
- [与 Python 的差异](../usage/testing/migration.md)：两套 SDK 的方法对照
