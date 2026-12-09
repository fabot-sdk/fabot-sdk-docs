---
title: Arms
status: draft
description: C++ dual-arm interface: coupling, admittance drag, synchronised trajectories and dual-arm state.
owner: fabot-core
updated: 2026-12-09
---

# Arms

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/arms.md) of the same name.

Dual-arm coupling, admittance dragging and synchronised trajectories. Compared with Arm it adds dual-arm `mode` / `impedance` / `brake` and drops compliance and force control.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_joint` | Command | 1000 ms | `DualJointState` |
| `get_pose` | Command | 1000 ms | `DualPose` |
| `get_mode` / `set_mode` | Command | 1000 / 2000 ms | `ArmsMode` |
| `get_impedance` / `set_impedance` | Command | 2000 / 5000 ms | Admittance parameters |
| `get_brake` / `set_brake` | Command | 10000 ms | `DualBrakeState` |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 2000 ms | Joint velocity limit |
| `get_linear_velocity_limit` / `set_linear_velocity_limit` | Command | 2000 ms | Linear velocity limit |
| `get_angular_velocity_limit` / `set_angular_velocity_limit` | Command | 2000 ms | Angular velocity limit |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 2000 ms | Joint acceleration limit |
| `get_linear_acceleration_limit` / `set_linear_acceleration_limit` | Command | 2000 ms | Linear acceleration limit |
| `get_angular_acceleration_limit` / `set_angular_acceleration_limit` | Command | 2000 ms | Angular acceleration limit |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | Jerk limit |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | Default duration |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | Arrival thresholds |
| `servo_pose` | Command | 1000 ms | Dual-arm pose servo |
| `move_joint` / `move_joint_path` | Operation | — | Joint motion and path |
| `move_pose` / `move_pose_relative` / `move_pose_path` | Operation | — | Pose and path |
| `move_pose_arc_by_points` / `move_pose_arc_by_center` | Operation | — | Arcs |
| `joint` / `pose` | Channel | — | `DualJointState` / `DualPose` |
| `get_joints` | Command | 1000 ms | Alias |

Operation classes share Arm's seven names; channel classes: `JointChannel`, `PoseChannel`.

## See also

- [C++ API Reference Overview](./index.md)
