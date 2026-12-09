---
title: Hand
status: draft
description: C++ hand interface: per-finger opening, joints, tactile arrays and three channels.
owner: fabot-core
updated: 2026-12-09
---

# Hand

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/hand.md) of the same name.

Multi-finger opening, joints and tactile arrays.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_opening` | Command | 1000 ms | Per-finger opening, `std::vector<double>` |
| `get_joint` | Command | 1000 ms | Joint state `JointState` |
| `get_tactile` | Command | 1000 ms | Tactile arrays `HandTactile` |
| `get_velocity_limit` / `set_velocity_limit` | Command | 1000 / 8000 ms | Per-finger velocity limit |
| `get_force_limit` / `set_force_limit` | Command | 1000 / 8000 ms | Per-finger force limit |
| `get_acceleration_limit` / `set_acceleration_limit` | Command | 1000 ms | Acceleration limit |
| `get_jerk_limit` / `set_jerk_limit` | Command | 1000 ms | Jerk limit |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | Default duration |
| `get_arrival_thresholds` / `set_arrival_thresholds` | Command | 1000 ms | Arrival thresholds (wait budget defaults to 10 s) |
| `servo_opening` | Command | 1000 ms | Opening servo |
| `servo_joint` | Command | 1000 ms | Joint servo |
| `move_opening` | Operation | — | Opening motion |
| `move_joint` / `move_joint_path` | Operation | — | Joint motion and path |
| `opening` / `joint` / `tactile` | Channel | — | Opening / joint / tactile |
| `get_joints` | Command | 1000 ms | Alias |

Operation classes: `MoveOpeningOperation`, `MoveJointOperation`, `MoveJointPathOperation`.

Channel classes: `OpeningChannel`, `JointChannel`, `TactileChannel`.

:::note Asymmetric defaults on the limit commands
Hand's `set_velocity_limit` and `set_force_limit` default to 8000 ms while their getters default to 1000 ms. Pass a third argument explicitly to fail faster or wait longer. The table above reflects the real values.
:::

### Reading tactile data

```cpp
const auto tactile = robot.left_hand().get_tactile();
// HandTactile is organised per finger: thumb / index / middle / ring / pinky
// Each finger is a FingerTactile
```

## See also

- [C++ API Reference Overview](./index.md)
