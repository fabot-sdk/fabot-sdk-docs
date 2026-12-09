---
title: 运动 Motion
status: draft
description: C++ 全身运动接口：运动体制、全身关节与位姿目标、回零、预设与质心。
owner: fabot-core
updated: 2026-12-09
---

# 运动 Motion

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/motion.md) 结构对应。

全身运动体制、全身关节 / 位姿目标、回零与预设。

:::note 先看 Mode
`MotionMode` 是控制体制（`HOLD` / `OCS2` / `MOVEJ`），与 `robot.state()` 的运行状态不是同一概念。切换体制用 `set_mode`，它比其他命令慢，默认超时 7000 ms。
:::

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_joint` | Command | 1000 ms | 全身关节 `WholeBodyJointState` |
| `get_wbc_state` | Command | 1000 ms | 全身控制状态 `WbcState` |
| `get_center_of_mass` | Command | 1000 ms | 质心 `CenterOfMass` |
| `get_mode` / `set_mode` | Command | 1000 / 7000 ms | `MotionMode` |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 1000 ms | 关节速度上限 |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 1000 ms | 关节加速度上限 |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | jerk 上限 |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | 缺省时长 |
| `servo_pose` | Command | 1000 ms | 左右臂与躯干的位姿伺服 |
| `move_home` | Operation | — | 回零，`Home` |
| `move_preset` | Operation | — | 预设构型，`Preset` |
| `move_joint` | Operation | — | 关节运动，`JointMove` |
| `move_joint_path` | Operation | — | 关节轨迹，`JointPath` |
| `move_pose` | Operation | — | 位姿运动，`PoseMove` |
| `joint` | Channel | — | 全身关节流 |
| `wbc_state` | Channel | — | 全身控制状态流 |
| `center_of_mass` | Channel | — | 质心流 |
| `get_joints` | Command | 1000 ms | 别名 |

Operation 类：`MoveHomeOperation`、`MovePresetOperation`、`MoveJointOperation`、`MoveJointPathOperation`、`MovePoseOperation`。

Channel 类：`JointChannel`、`WbcStateChannel`、`CenterOfMassChannel`。

## 相关

- [C++ API 参考总览](./index.md)
