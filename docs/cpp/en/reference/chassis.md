---
title: Chassis
status: draft
description: C++ chassis interface: velocity servo, pose and station navigation, parking / lock / pause.
owner: fabot-core
updated: 2026-12-09
---

# Chassis

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/chassis.md) of the same name.

Velocity servo, map navigation, station navigation, parking and lock. **Most defaults are 3000 ms**, longer than upper-body modules.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_pose` | Command | 3000 ms | `Pose2d` |
| `set_pose` | Command | 5000 ms | Reset the pose |
| `get_twist` | Command | 3000 ms | `Twist2d` |
| `get_stage` | Command | 3000 ms | Navigation stage `ChassisStage` |
| `get_odometer` | Command | 3000 ms | Accumulated travel `Odometer` |
| `get_station` | Command | 5000 ms | Station info |
| `get_mode` / `set_mode` | Command | 3000 ms | `ChassisMode` |
| `get_parking` / `set_parking` | Command | 3000 ms | Parking |
| `get_lock` / `set_lock` | Command | 3000 ms | Lock |
| `get_pause` / `set_pause` | Command | 3000 ms | Pause |
| `get_linear_velocity_limit` / `set_linear_velocity_limit` | Command | 3000 ms | Linear velocity limit |
| `get_angular_velocity_limit` / `set_angular_velocity_limit` | Command | 3000 ms | Angular velocity limit |
| `get_linear_acceleration_limit` / `set_linear_acceleration_limit` | Command | 3000 ms | Linear acceleration limit |
| `get_angular_acceleration_limit` / `set_angular_acceleration_limit` | Command | 3000 ms | Angular acceleration limit |
| `servo_twist` | Command | 2000 ms | Velocity command |
| `stop` | Command | 5000 ms | Platform-side braking |
| `move_pose` | Operation | — | Pose target (with convenience overload) |
| `move_pose_relative` | Operation | — | Relative pose |
| `move_station` | Operation | — | Station navigation |
| `pose` / `twist` / `stage` | Channel | — | `Pose2d` / `Twist2d` / stage |
| `get_stations` | Command | 1000 ms | Alias |

Operation classes: `MovePoseOperation`, `MovePoseRelativeOperation`, `MoveStationOperation`.

Channel classes: `PoseChannel`, `TwistChannel`, `StageChannel`.

`move_pose` and `move_station` each have a convenience overload taking plain arguments rather than a request object:

```cpp
// Target pose + navigation mode + tolerances + wait budget
auto op = robot.chassis().move_pose(target, fabot::chassis::NavigationMode::AUTONOMOUS,
                                    0.05, 0.1, 30.0);
// Station id + navigation mode + wait budget
auto op2 = robot.chassis().move_station("dock_a");
```

## See also

- [C++ API Reference Overview](./index.md)
