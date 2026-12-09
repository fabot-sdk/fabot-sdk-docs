---
title: Arm
status: draft
description: C++ arm interface: joint and pose motion, six-axis force, compliance control, velocity / acceleration limits and four data channels.
owner: fabot-core
updated: 2026-12-09
---

# Arm

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/arm.md) of the same name.

Single-arm joint motion, end-effector pose, six-axis force and compliance control.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_joint` | Command | 1000 ms | Joint state `JointState` |
| `get_pose` | Command | 1000 ms | End-effector pose `Pose3d` |
| `get_wrench` | Command | 1000 ms | Six-axis force |
| `get_filtered_wrench` | Command | 1000 ms | Filtered six-axis force |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 1000 ms | Joint velocity limit |
| `get_linear_velocity_limit` / `set_linear_velocity_limit` | Command | 1000 ms | Linear velocity limit |
| `get_angular_velocity_limit` / `set_angular_velocity_limit` | Command | 1000 ms | Angular velocity limit |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 1000 ms | Joint acceleration limit |
| `get_linear_acceleration_limit` / `set_linear_acceleration_limit` | Command | 1000 ms | Linear acceleration limit |
| `get_angular_acceleration_limit` / `set_angular_acceleration_limit` | Command | 1000 ms | Angular acceleration limit |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | Joint jerk limit |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | Default motion duration |
| `get_brake` / `set_brake` | Command | 10000 ms | Brake state and control |
| `get_enable` / `set_enable` | Command | 1000 / 3000 ms | Enable state and enable |
| `set_wrench_zero` | Command | 1000 ms | Zero the force sensor |
| `get_compliance_mask` / `set_compliance_mask` | Command | 1000 ms | Compliance axis mask |
| `get_compliance_wrench` / `set_compliance_wrench` | Command | 1000 ms | Compliance target force |
| `get_compliance_linear_limit` / `set_compliance_linear_limit` | Command | 1000 ms | Compliance linear limit |
| `get_compliance_angular_limit` / `set_compliance_angular_limit` | Command | 1000 ms | Compliance angular limit |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | Arrival thresholds |
| `servo_pose` | Command | 3000 ms | Pose servo command |
| `servo_twist` | Command | 1000 ms | Velocity servo command |
| `move_joint` | Operation | — | Joint motion, `JointMove` |
| `move_joint_path` | Operation | — | Joint path, `JointPathMove` |
| `move_pose` | Operation | — | Pose motion, `PoseMove` |
| `move_pose_relative` | Operation | — | Relative pose, `PoseMove` |
| `move_pose_path` | Operation | — | Pose path, `PosePathMove` |
| `move_pose_arc_by_points` | Operation | — | Arc through points, `PoseArcPointsMove` |
| `move_pose_arc_by_center` | Operation | — | Arc by centre, `PoseArcCenterMove` |
| `joint` | Channel | — | Joint stream, frames are `JointState` |
| `pose` | Channel | — | Pose stream, frames are `Pose3d` |
| `wrench` | Channel | — | Force stream, frames are `Wrench3d` |
| `filtered_wrench` | Channel | — | Filtered force stream, frames are `Wrench3d` |
| `get_joints` | Command | 1000 ms | Alias of `get_joint`, takes `Empty` |

Operation classes: `MoveJointOperation`, `MoveJointPathOperation`, `MovePoseOperation`, `MovePoseRelativeOperation`, `MovePosePathOperation`, `MovePoseArcByPointsOperation`, `MovePoseArcByCenterOperation`.

Channel classes: `JointChannel`, `PoseChannel`, `WrenchChannel`, `FilteredWrenchChannel`.

### Motion request bodies

`JointMove` fields (the only argument to `move_joint`):

| Field | Type | Meaning |
|-------|------|---------|
| `target` | `std::unique_ptr<JointPositions>` | Target joint angles in radians |
| `tolerance` | `double` | Arrival tolerance |
| `duration` | `double` | Total duration in `DURATION` mode |
| `wait_timeout` | `double` | Wait budget for this call |
| `mode` | `TimingMode` | `DEFAULT` / `DURATION` / `VELOCITY` |
| `velocity` / `acceleration` / `jerk` | `double` | Constraints in `VELOCITY` mode |

```cpp
fabot::arm::JointMove request;
request.target = std::make_unique<fabot::types::JointPositions>();
request.target->positions = {0.0, -0.5, 0.0, -1.2, 0.0, 1.0, 0.0};
request.mode = fabot::types::TimingMode::DURATION;
request.duration = 2.0;
auto op = robot.left_arm().move_joint(request);
```

## See also

- [C++ API Reference Overview](./index.md)
