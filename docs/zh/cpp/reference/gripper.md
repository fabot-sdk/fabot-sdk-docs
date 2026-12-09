---
title: 夹爪 Gripper
status: draft
description: C++ 夹爪接口：开合度、速度 / 力上限、伺服与开合运动。
owner: fabot-core
updated: 2026-12-09
---

# 夹爪 Gripper

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/gripper.md) 结构对应。

开合度、速度 / 力上限与伺服。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_opening` | Command | 1000 ms | 当前开合度 |
| `get_joint` | Command | 1000 ms | 关节状态 `JointState` |
| `get_velocity_limit` / `set_velocity_limit` | Command | 8000 ms | 速度上限 |
| `get_force_limit` / `set_force_limit` | Command | 8000 ms | 力上限 |
| `get_acceleration_limit` / `set_acceleration_limit` | Command | 1000 ms | 加速度上限 |
| `get_jerk_limit` / `set_jerk_limit` | Command | 1000 ms | jerk 上限 |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | 缺省时长 |
| `servo_opening` | Command | 1000 ms | 开合度伺服 |
| `servo_joint` | Command | 1000 ms | 关节伺服 |
| `move_opening` | Operation | — | 运动到开合度，`OpeningMove` |
| `move_joint` | Operation | — | 关节运动，`JointMove` |
| `opening` | Channel | — | 开合度流 |
| `joint` | Channel | — | 关节流 |
| `get_joints` | Command | 1000 ms | 别名 |

Operation 类：`MoveOpeningOperation`、`MoveJointOperation`。

Channel 类：`OpeningChannel`、`JointChannel`。

### 开合运动

```cpp
fabot::gripper::OpeningMove request;
request.target = 0.6;              // 目标开合度
request.wait_timeout = 5.0;        // 本次调用的等待上限
auto op = robot.left_gripper().move_opening(request);
auto snapshot = op.get();
```

`OpeningMove` 的字段：`target`、`tolerance`、`wait_timeout`、`mode`（`TimingMode`）、`velocity` / `acceleration` / `jerk`。

`target` 的单位与取值区间由夹爪型号决定，读一次 `get_opening()` 即可知道当前量纲。

## 相关

- [C++ API 参考总览](./index.md)
