---
title: Body
status: draft
description: C++ torso interface: torso joints, waist pose, velocity servo and constraint mode.
owner: fabot-core
updated: 2026-12-09
---

# Body

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/body.md) of the same name.

Torso joint motion, waist pose and velocity servo.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_joint` | Command | 1000 ms | `JointState` |
| `get_pose` | Command | 1000 ms | Waist pose `Pose3d` |
| `get_mode` / `set_mode` | Command | 1000 ms | `BodyMode` |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 1000 ms | Joint velocity limit |
| `get_linear_velocity_limit` / `set_linear_velocity_limit` | Command | 1000 ms | Linear velocity limit |
| `get_angular_velocity_limit` / `set_angular_velocity_limit` | Command | 1000 ms | Angular velocity limit |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 1000 ms | Joint acceleration limit |
| `get_linear_acceleration_limit` / `set_linear_acceleration_limit` | Command | 1000 ms | Linear acceleration limit |
| `get_angular_acceleration_limit` / `set_angular_acceleration_limit` | Command | 1000 ms | Angular acceleration limit |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | Jerk limit |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | Default duration |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | Arrival thresholds (joint tolerance and wait budget) |
| `servo_waist_twist` | Command | 1000 ms | Waist velocity servo (lift / turn / pitch) |
| `servo_pose` | Command | 1000 ms | Waist pose servo |
| `move_joint` / `move_joint_path` | Operation | — | Joint motion and path |
| `move_waist` / `move_waist_relative` | Operation | — | Waist pose and relative pose |
| `move_pose` / `move_pose_relative` | Operation | — | Pose and relative pose |
| `joint` / `pose` | Channel | — | `JointState` / `Pose3d` |
| `get_joints` | Command | 1000 ms | Alias |

Operation classes: `MoveJointOperation`, `MoveJointPathOperation`, `MoveWaistOperation`, `MoveWaistRelativeOperation`, `MovePoseOperation`, `MovePoseRelativeOperation`.

Channel classes: `JointChannel`, `PoseChannel`.

## See also

- [C++ API Reference Overview](./index.md)
