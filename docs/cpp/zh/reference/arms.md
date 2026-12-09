---
title: 双臂 Arms
status: draft
description: C++ 双臂接口：双臂耦合、导纳拖拽、同步轨迹与双臂状态。
owner: fabot-core
updated: 2026-12-09
---

# 双臂 Arms

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/arms.md) 结构对应。

双臂耦合、导纳拖拽与同步轨迹。比 Arm 多 `mode` / `impedance` / `brake` 的双臂版本，少柔顺与力控。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_joint` | Command | 1000 ms | `DualJointState` |
| `get_pose` | Command | 1000 ms | `DualPose` |
| `get_mode` / `set_mode` | Command | 1000 / 2000 ms | `ArmsMode` |
| `get_impedance` / `set_impedance` | Command | 2000 / 5000 ms | 导纳参数 |
| `get_brake` / `set_brake` | Command | 10000 ms | `DualBrakeState` |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 2000 ms | 关节速度上限 |
| `get_linear_velocity_limit` / `set_linear_velocity_limit` | Command | 2000 ms | 线速度上限 |
| `get_angular_velocity_limit` / `set_angular_velocity_limit` | Command | 2000 ms | 角速度上限 |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 2000 ms | 关节加速度上限 |
| `get_linear_acceleration_limit` / `set_linear_acceleration_limit` | Command | 2000 ms | 线加速度上限 |
| `get_angular_acceleration_limit` / `set_angular_acceleration_limit` | Command | 2000 ms | 角加速度上限 |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | jerk 上限 |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | 缺省时长 |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | 到位阈值 |
| `servo_pose` | Command | 1000 ms | 左右臂位姿伺服 |
| `move_joint` / `move_joint_path` | Operation | — | 关节与轨迹 |
| `move_pose` / `move_pose_relative` / `move_pose_path` | Operation | — | 位姿与轨迹 |
| `move_pose_arc_by_points` / `move_pose_arc_by_center` | Operation | — | 圆弧 |
| `joint` / `pose` | Channel | — | `DualJointState` / `DualPose` |
| `get_joints` | Command | 1000 ms | 别名 |

Operation 类与 Arm 同名（`MoveJointOperation` 等 7 个）；Channel 类：`JointChannel`、`PoseChannel`。

## 相关

- [C++ API 参考总览](./index.md)
