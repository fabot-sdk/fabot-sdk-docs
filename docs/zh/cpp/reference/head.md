---
title: 头部 Head
status: draft
description: C++ 头部接口：俯仰 / 偏航关节、位姿运动与约束模式。
owner: fabot-core
updated: 2026-12-09
---

# 头部 Head

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/head.md) 结构对应。

头部俯仰 / 偏航、位姿运动与约束模式。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_joint` | Command | 1000 ms | `JointState` |
| `get_pose` | Command | 1000 ms | `Pose3d` |
| `get_mode` / `set_mode` | Command | 1000 ms | `HeadMode` |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 1000 ms | 关节速度上限 |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 1000 ms | 关节加速度上限 |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | jerk 上限 |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | 缺省时长 |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | 到位阈值 |
| `servo_pose` | Command | 1000 ms | 位姿伺服 |
| `move_joint` / `move_joint_path` | Operation | — | 关节与轨迹 |
| `move_pose` | Operation | — | 位姿运动 |
| `joint` / `pose` | Channel | — | `JointState` / `Pose3d` |
| `get_joints` | Command | 1000 ms | 别名 |

Operation 类：`MoveJointOperation`、`MoveJointPathOperation`、`MovePoseOperation`。

Channel 类：`JointChannel`、`PoseChannel`。

## 相关

- [C++ API 参考总览](./index.md)
