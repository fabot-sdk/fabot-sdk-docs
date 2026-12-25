---
title: 夹爪示例
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 夹爪示例

开合度、速度 / 力上限与伺服，入口是 `robot.left_gripper()` / `robot.right_gripper()`。

> 本页与 [Python 示例](../../python/reference/gripper.md) 逐项对应。接口全表见 [夹爪示例](../reference/gripper.md)。

## 设限后开合

```cpp
auto gripper = robot.left_gripper();

gripper.set_velocity_limit(0.1);
gripper.set_force_limit(20.0);

fabot::gripper::OpeningMove move;
move.target = 0.8;                 // 必填；全闭传 0.0
move.wait_timeout = 5.0;
auto op = gripper.move_opening(move);
```

## 开合度伺服

```cpp
gripper.servo_opening(0.5);
const auto opening = gripper.get_opening();
std::cout << opening << '\n';
```

## 订阅开合度流

```cpp
auto channel = gripper.opening();
auto sub = channel.on_frame([](fabot::gripper::OpeningChannelEvent event) {
    if (auto* frame = std::get_if<fabot::gripper::OpeningChannelFrame>(&event)) {
        // frame->payload
    }
});
```

:::note 量纲看型号
`target` 的取值区间由夹爪型号决定。先 `get_opening()` 读一次当前值，确认量纲再下发。
:::

## 相关

- [夹爪 Gripper](../reference/gripper.md)
- [末端执行器](../index.md)：夹爪与灵巧手的区别
