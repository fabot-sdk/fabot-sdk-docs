---
title: 整机示例：急停与故障事件
status: draft
owner: fabot-core
updated: 2026-12-16
---

# 整机示例：急停与故障事件

整机级入口都在 `fabot::Robot` 上：`estop()`、`events()`、`status()`、`faults()`。接口全表见 [Robot 门面](../reference/robot.md)。

## 读取整机状态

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

## 触发与解除急停

急停按来源分账：`engage` 登记一个来源，`release` 撤回同一个来源。还有其它来源时锁存仍为 assert。

```cpp
const auto engaged = robot.estop().engage("maintenance", "my_app");
std::cout << "asserted=" << std::boolalpha << engaged.asserted << '\n';

// …处理完现场后撤回本应用登记的来源
const auto released = robot.estop().release("maintenance", "my_app");
std::cout << "asserted=" << std::boolalpha << released.asserted << '\n';
```

`active_sources` 列出仍按下的来源，可以据此判断是不是自己该撤的那一个。

## 订阅状态与故障变化

整机状态变化是 manager 事件，走 `events()` 的类型化入口：

```cpp
auto token = robot.events().robot_state_changed().subscribe(
    [](fabot::client::Result<fabot::client::RobotStateChangedEvent> event) {
        if (!event) {
            return;
        }
        const auto& state = event.value().robot_state;
        // 回调在 SDK 的 I/O 线程上：只做轻量处理
        (void)state;
    });
```

字典要注意：**回调里不能调同步接口**，否则抛 `std::logic_error`。要阻塞处理就丢到自己的线程。

## 相关

- [Robot 门面](../reference/robot.md)：整机入口全表
- [状态、故障与生命周期](../usage/data/status-faults.md)：概念与字段
- [事件与数据通道](../usage/data/events-channels.md)：订阅模型
