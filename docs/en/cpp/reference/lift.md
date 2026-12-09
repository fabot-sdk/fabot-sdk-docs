---
title: Lift
status: draft
description: C++ lift interface: height read/write, absolute and relative moves, homing, height points and servo.
owner: fabot-core
updated: 2026-12-09
---

# Lift

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/lift.md) of the same name.

Height read/write, absolute and relative motion, homing and servo.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_height` | Command | 1000 ms | `LiftState` |
| `get_enable` / `set_enable` | Command | 1000 / 3000 ms | Enable state and enable |
| `get_velocity_limit` / `set_velocity_limit` | Command | 1000 ms | Velocity limit |
| `get_acceleration_limit` / `set_acceleration_limit` | Command | 1000 ms | Acceleration limit |
| `get_jerk_limit` / `set_jerk_limit` | Command | 1000 ms | Jerk limit |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | Default duration |
| `servo_height` | Command | 1000 ms | Height servo |
| `stop` | Command | 2000 ms | Stop |
| `set_height_zero` | Command | 2000 ms | Set the zero point |
| `get_height_points` | Command | 1000 ms | Stored height points |
| `save_height_point` | Command | 2000 ms | Save a height point |
| `delete_height_point` | Command | 2000 ms | Delete a height point |
| `move_height` | Operation | — | Absolute height, `HeightMove` |
| `move_height_relative` | Operation | — | Relative height |
| `move_home` | Operation | — | Homing, `HomeMove` |
| `move_height_point` | Operation | — | Go to a named height point, `HeightPointName` |
| `height` | Channel | — | Height stream |

Operation classes: `MoveHeightOperation`, `MoveHeightRelativeOperation`, `MoveHomeOperation`, `MoveHeightPointOperation`.

Channel classes: `HeightChannel`.

## See also

- [C++ API Reference Overview](./index.md)
