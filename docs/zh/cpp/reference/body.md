---
title: 躯干 Body
status: draft
description: C++ 躯干接口：躯干关节、腰部位姿、速度伺服与约束模式。
owner: fabot-core
updated: 2026-12-09
---

# 躯干 Body

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/body.md) 结构对应。

躯干关节运动、腰部位姿与速度伺服。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_joint` | Command | 1000 ms | `JointState` |
| `get_pose` | Command | 1000 ms | 腰部位姿 `Pose3d` |
| `get_mode` / `set_mode` | Command | 1000 ms | `BodyMode` |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 1000 ms | 关节速度上限 |
| `get_linear_velocity_limit` / `set_linear_velocity_limit` | Command | 1000 ms | 线速度上限 |
| `get_angular_velocity_limit` / `set_angular_velocity_limit` | Command | 1000 ms | 角速度上限 |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 1000 ms | 关节加速度上限 |
| `get_linear_acceleration_limit` / `set_linear_acceleration_limit` | Command | 1000 ms | 线加速度上限 |
| `get_angular_acceleration_limit` / `set_angular_acceleration_limit` | Command | 1000 ms | 角加速度上限 |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | jerk 上限 |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | 缺省时长 |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | 到位阈值（关节容差与等待预算） |
| `servo_waist_twist` | Command | 1000 ms | 腰部速度伺服（升降 / 转向 / 俯仰） |
| `servo_pose` | Command | 1000 ms | 腰部位姿伺服 |
| `move_joint` / `move_joint_path` | Operation | — | 关节与轨迹 |
| `move_waist` / `move_waist_relative` | Operation | — | 腰部位姿与相对位姿 |
| `move_pose` / `move_pose_relative` | Operation | — | 位姿与相对位姿 |
| `joint` / `pose` | Channel | — | `JointState` / `Pose3d` |
| `get_joints` | Command | 1000 ms | 别名 |

Operation 类：`MoveJointOperation`、`MoveJointPathOperation`、`MoveWaistOperation`、`MoveWaistRelativeOperation`、`MovePoseOperation`、`MovePoseRelativeOperation`。

Channel 类：`JointChannel`、`PoseChannel`。

## 相关

- [C++ API 参考总览](./index.md)
