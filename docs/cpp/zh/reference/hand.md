---
title: 灵巧手 Hand
status: draft
description: C++ 灵巧手接口：多指开合度、关节、触觉阵列与三路通道。
owner: fabot-core
updated: 2026-12-09
---

# 灵巧手 Hand

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/hand.md) 结构对应。

多指开合度、关节与触觉阵列。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_opening` | Command | 1000 ms | 各指开合度，`std::vector<double>` |
| `get_joint` | Command | 1000 ms | 关节状态 `JointState` |
| `get_tactile` | Command | 1000 ms | 触觉阵列 `HandTactile` |
| `get_velocity_limit` / `set_velocity_limit` | Command | 1000 / 8000 ms | 速度上限（按指） |
| `get_force_limit` / `set_force_limit` | Command | 1000 / 8000 ms | 力上限（按指） |
| `get_acceleration_limit` / `set_acceleration_limit` | Command | 1000 ms | 加速度上限 |
| `get_jerk_limit` / `set_jerk_limit` | Command | 1000 ms | jerk 上限 |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | 缺省时长 |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | 到位阈值（等待预算默认 10 秒） |
| `servo_opening` | Command | 1000 ms | 开合度伺服 |
| `servo_joint` | Command | 1000 ms | 关节伺服 |
| `move_opening` | Operation | — | 开合度运动 |
| `move_joint` / `move_joint_path` | Operation | — | 关节与轨迹 |
| `opening` / `joint` / `tactile` | Channel | — | 开合度 / 关节 / 触觉 |
| `get_joints` | Command | 1000 ms | 别名 |

Operation 类：`MoveOpeningOperation`、`MoveJointOperation`、`MoveJointPathOperation`。

Channel 类：`OpeningChannel`、`JointChannel`、`TactileChannel`。

:::note set_velocity_limit 与 set_force_limit 的默认值不对称
Hand 的这两个 setter 默认 8000 ms，而对应 getter 是 1000 ms。要更快失败，显式传第三参；要更长等待，也显式给值。上表照实标出。
:::

### 读触觉

```cpp
const auto tactile = robot.left_hand().get_tactile();
// HandTactile 按指组织：thumb / index / middle / ring / pinky
// 每指是一个 FingerTactile
```

## 相关

- [C++ API 参考总览](./index.md)
