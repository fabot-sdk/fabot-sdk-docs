---
title: Chassis Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Chassis Example

Velocity servo, station and pose navigation, parking and lock through `robot.chassis()`. Chassis commands default to 3000 ms, longer than upper-body modules.

> This page pairs with the [Python example](../../python/reference/chassis.md). The full API table is in [Chassis Example](../reference/chassis.md).

## Velocity servo

```cpp
// Forward at 0.2 m/s without turning
robot.chassis().servo_twist(0.2, 0.0, 0.0);
```

## Go to a station

```cpp
auto op = robot.chassis().move_station("dock_a");
auto snapshot = op.get();

// Cancel before arrival if needed
if (need_abort) {
    snapshot = op.cancel();
}
```

## Navigate to a pose

```cpp
fabot::chassis::PoseMove move;
move.target = std::make_unique<fabot::types::Pose2d>();
move.target->x = 1.5;
move.target->y = 0.0;
move.target->theta = 0.0;
move.position_tolerance = 0.05;
move.wait_timeout = 30.0;

auto op = robot.chassis().move_pose(move);
```

## Read state and park

```cpp
const auto pose = robot.chassis().get_pose();
const auto stage = robot.chassis().get_stage();
std::cout << pose.x << ',' << pose.y << " stage="
          << static_cast<int>(stage) << '\n';

robot.chassis().set_parking(true);
robot.chassis().set_parking(false);
```

## See also

- [Chassis](../reference/chassis.md): every command and its default timeout
- [Commands and Long-Running Operations](../usage/basics/commands-operations.md): cancelling navigation Operations
