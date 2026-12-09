---
title: Motion
status: draft
description: C++ whole-body motion interface: motion regime, whole-body joint and pose targets, homing, presets and centre of mass.
owner: fabot-core
updated: 2026-12-09
---

# Motion

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/motion.md) of the same name.

Whole-body motion regime, whole-body joint / pose targets, homing and presets.

:::note Check Mode first
`MotionMode` is the control regime (`HOLD` / `OCS2` / `MOVEJ`), a different concept from the run state in `robot.state()`. Switch regimes with `set_mode`, which is slower than other commands and defaults to a 7000 ms timeout.
:::

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_joint` | Command | 1000 ms | Whole-body joints `WholeBodyJointState` |
| `get_wbc_state` | Command | 1000 ms | Whole-body control state `WbcState` |
| `get_center_of_mass` | Command | 1000 ms | Centre of mass `CenterOfMass` |
| `get_mode` / `set_mode` | Command | 1000 / 7000 ms | `MotionMode` |
| `get_joint_velocity_limit` / `set_joint_velocity_limit` | Command | 1000 ms | Joint velocity limit |
| `get_joint_acceleration_limit` / `set_joint_acceleration_limit` | Command | 1000 ms | Joint acceleration limit |
| `get_joint_jerk_limit` / `set_joint_jerk_limit` | Command | 1000 ms | Jerk limit |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | Default duration |
| `servo_pose` | Command | 1000 ms | Pose servo for both arms and torso |
| `move_home` | Operation | — | Homing, `Home` |
| `move_preset` | Operation | — | Preset posture, `Preset` |
| `move_joint` | Operation | — | Joint motion, `JointMove` |
| `move_joint_path` | Operation | — | Joint path, `JointPath` |
| `move_pose` | Operation | — | Pose motion, `PoseMove` |
| `joint` | Channel | — | Whole-body joint stream |
| `wbc_state` | Channel | — | Whole-body control state stream |
| `center_of_mass` | Channel | — | Centre-of-mass stream |
| `get_joints` | Command | 1000 ms | Alias |

Operation classes: `MoveHomeOperation`, `MovePresetOperation`, `MoveJointOperation`, `MoveJointPathOperation`, `MovePoseOperation`.

Channel classes: `JointChannel`, `WbcStateChannel`, `CenterOfMassChannel`.

## See also

- [C++ API Reference Overview](./index.md)
