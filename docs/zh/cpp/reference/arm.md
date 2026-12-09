---
title: 机械臂 Arm
status: draft
description: C++ 机械臂接口：关节与末端位姿运动、六维力、柔顺控制、速度 / 加速度限制与四个数据通道。
owner: fabot-core
updated: 2026-12-09
---

# 机械臂 Arm

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/arm.md) 结构对应。

单臂关节运动、末端位姿、六维力与柔顺控制。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_joint` | Command | 1000 ms | 关节状态 `JointState` |
| `get_pose` | Command | 1000 ms | 末端位姿 `Pose3d` |
| `get_wrench` | Command | 1000 ms | 六维力 |
| `get_filtered_wrench` | Command | 1000 ms | 滤波后的六维力 |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 1000 ms | 关节速度上限 |
| `get_linear_velocity_limit` / `set_linear_velocity_limit` | Command | 1000 ms | 线速度上限 |
| `get_angular_velocity_limit` / `set_angular_velocity_limit` | Command | 1000 ms | 角速度上限 |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 1000 ms | 关节加速度上限 |
| `get_linear_acceleration_limit` / `set_linear_acceleration_limit` | Command | 1000 ms | 线加速度上限 |
| `get_angular_acceleration_limit` / `set_angular_acceleration_limit` | Command | 1000 ms | 角加速度上限 |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | 关节 jerk 上限 |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | 缺省运动时长 |
| `get_brake` / `set_brake` | Command | 10000 ms | 抱闸状态与开关 |
| `get_enable` / `set_enable` | Command | 1000 / 3000 ms | 使能状态与使能 |
| `set_wrench_zero` | Command | 1000 ms | 六维力清零 |
| `get_compliance_mask` / `set_compliance_mask` | Command | 1000 ms | 柔顺轴掩码 |
| `get_compliance_wrench` / `set_compliance_wrench` | Command | 1000 ms | 柔顺目标力 |
| `get_compliance_linear_limit` / `set_compliance_linear_limit` | Command | 1000 ms | 柔顺线位移上限 |
| `get_compliance_angular_limit` / `set_compliance_angular_limit` | Command | 1000 ms | 柔顺角位移上限 |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | 到位阈值 |
| `servo_pose` | Command | 3000 ms | 位姿伺服指令 |
| `servo_twist` | Command | 1000 ms | 速度伺服指令 |
| `move_joint` | Operation | — | 关节运动，`JointMove` |
| `move_joint_path` | Operation | — | 关节轨迹，`JointPathMove` |
| `move_pose` | Operation | — | 位姿运动，`PoseMove` |
| `move_pose_relative` | Operation | — | 相对位姿运动，`PoseMove` |
| `move_pose_path` | Operation | — | 位姿轨迹，`PosePathMove` |
| `move_pose_arc_by_points` | Operation | — | 过点圆弧，`PoseArcPointsMove` |
| `move_pose_arc_by_center` | Operation | — | 圆心圆弧，`PoseArcCenterMove` |
| `joint` | Channel | — | 关节状态流，帧为 `JointState` |
| `pose` | Channel | — | 位姿流，帧为 `Pose3d` |
| `wrench` | Channel | — | 六维力流，帧为 `Wrench3d` |
| `filtered_wrench` | Channel | — | 滤波六维力流，帧为 `Wrench3d` |
| `get_joints` | Command | 1000 ms | `get_joint` 的别名，入参为 `Empty` |

Operation 类：`MoveJointOperation`、`MoveJointPathOperation`、`MovePoseOperation`、`MovePoseRelativeOperation`、`MovePosePathOperation`、`MovePoseArcByPointsOperation`、`MovePoseArcByCenterOperation`。

Channel 类：`JointChannel`、`PoseChannel`、`WrenchChannel`、`FilteredWrenchChannel`。

### 运动请求体

`JointMove` 的字段（`move_joint` 的唯一参数）：

| 字段 | 类型 | 说明 |
|------|------|------|
| `target` | `std::unique_ptr<JointPositions>` | 目标关节角，单位弧度 |
| `tolerance` | `double` | 到位容差 |
| `duration` | `double` | `DURATION` 模式下的总时长 |
| `wait_timeout` | `double` | 本次调用的等待上限 |
| `mode` | `TimingMode` | `DEFAULT` / `DURATION` / `VELOCITY` |
| `velocity` / `acceleration` / `jerk` | `double` | `VELOCITY` 模式下的约束 |

```cpp
fabot::arm::JointMove request;
request.target = std::make_unique<fabot::types::JointPositions>();
request.target->positions = {0.0, -0.5, 0.0, -1.2, 0.0, 1.0, 0.0};
request.mode = fabot::types::TimingMode::DURATION;
request.duration = 2.0;
auto op = robot.left_arm().move_joint(request);
```

## 相关

- [C++ API 参考总览](./index.md)
