---
title: Head
status: draft
description: C++ head interface: pitch / yaw joints, pose motion and constraint mode.
owner: fabot-core
updated: 2026-12-09
---

# Head

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/head.md) of the same name.

Head pitch / yaw, pose motion and constrained modes.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_joint` | Command | 1000 ms | `JointState` |
| `get_pose` | Command | 1000 ms | `Pose3d` |
| `get_mode` / `set_mode` | Command | 1000 ms | `HeadMode` |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 1000 ms | Joint velocity limit |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 1000 ms | Joint acceleration limit |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | Jerk limit |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | Default duration |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | Arrival thresholds |
| `servo_pose` | Command | 1000 ms | Pose servo |
| `move_joint` / `move_joint_path` | Operation | — | Joint motion and path |
| `move_pose` | Operation | — | Pose motion |
| `joint` / `pose` | Channel | — | `JointState` / `Pose3d` |
| `get_joints` | Command | 1000 ms | Alias |

Operation classes: `MoveJointOperation`, `MoveJointPathOperation`, `MovePoseOperation`.

Channel classes: `JointChannel`, `PoseChannel`.

## See also

- [C++ API Reference Overview](./index.md)
