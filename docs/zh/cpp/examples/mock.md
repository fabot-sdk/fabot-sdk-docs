---
title: Mock 示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Mock 示例

`Robot::mock()` 不打开传输，用于离线联调。命令钩子走 `on_<method>`，通道要经 `MockBackend` 注入。

> 本页与 [Python 示例](../usage/testing/mock.md) 逐项对应。接口全表见 [Mock 示例](../usage/testing/mock.md)。

## 最小 Mock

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

## 注入命令返回值

```cpp
auto robot = fabot::Robot::mock();

robot.left_arm().on_get_joint([] {
    fabot::types::JointState state;
    state.positions = {0.0, -0.5, 0.0, -1.2, 0.0, 1.0, 0.0};
    return state;
});

const auto joints = robot.left_arm().get_joint();
```

## 注入运动结果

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

## 注入通道与事件

Mock 默认没有通道 stub。要测数据流，用 `MockBackend` 加 `from_backend`：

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

## 设置版本与观测存储

```cpp
backend->set_version("1.2.0-dev.16");
backend->set_obs_store(store);
```

## 相关

- [Mock](../usage/testing/mock.md)：MockBackend 注入面
- [MockRobot 与钩子](../reference/robot.md)：`mock()` 与 `from_backend`
