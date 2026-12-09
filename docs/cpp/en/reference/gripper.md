---
title: Gripper
status: draft
description: C++ gripper interface: opening, velocity / force limits, servo and opening motion.
owner: fabot-core
updated: 2026-12-09
---

# Gripper

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/gripper.md) of the same name.

Opening, velocity and force limits, and servo.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_opening` | Command | 1000 ms | Current opening |
| `get_joint` | Command | 1000 ms | Joint state `JointState` |
| `get_velocity_limit` / `set_velocity_limit` | Command | 8000 ms | Velocity limit |
| `get_force_limit` / `set_force_limit` | Command | 8000 ms | Force limit |
| `get_acceleration_limit` / `set_acceleration_limit` | Command | 1000 ms | Acceleration limit |
| `get_jerk_limit` / `set_jerk_limit` | Command | 1000 ms | Jerk limit |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | Default duration |
| `servo_opening` | Command | 1000 ms | Opening servo |
| `servo_joint` | Command | 1000 ms | Joint servo |
| `move_opening` | Operation | — | Move to an opening, `OpeningMove` |
| `move_joint` | Operation | — | Joint motion, `JointMove` |
| `opening` | Channel | — | Opening stream |
| `joint` | Channel | — | Joint stream |
| `get_joints` | Command | 1000 ms | Alias |

Operation classes: `MoveOpeningOperation`, `MoveJointOperation`.

Channel classes: `OpeningChannel`, `JointChannel`.

### Opening motion

```cpp
fabot::gripper::OpeningMove request;
request.target = 0.6;              // target opening
request.wait_timeout = 5.0;        // wait budget for this call
auto op = robot.left_gripper().move_opening(request);
auto snapshot = op.get();
```

`OpeningMove` fields: `target`, `tolerance`, `wait_timeout`, `mode` (`TimingMode`), `velocity` / `acceleration` / `jerk`.

The unit and range of `target` depend on the gripper model; read `get_opening()` once to learn the scale.

## See also

- [C++ API Reference Overview](./index.md)
