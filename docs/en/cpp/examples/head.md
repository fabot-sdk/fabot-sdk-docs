---
title: Head Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Head Example

Head pitch and yaw, pose motion and constraint mode through `robot.head()`.

> This page pairs with the [Python example](../../python/reference/head.md). The full API table is in [Head Example](../reference/head.md).

## Joint motion

```cpp
fabot::head::JointMove move;
move.target = std::make_unique<fabot::types::JointPositions>();
move.target->positions = {0.3, -0.2};          // yaw / pitch, radians
move.mode = fabot::types::TimingMode::DURATION;
move.duration = 1.0;

auto op = robot.head().move_joint(move);
```

## Pose motion

```cpp
fabot::head::PoseMove pose;
pose.target = std::make_unique<fabot::types::Pose3d>();
pose.target->qw = 1.0;
pose.mode = fabot::types::TimingMode::DURATION;
pose.duration = 1.0;

auto op = robot.head().move_pose(pose);
```

## Tune arrival thresholds

```cpp
robot.head().set_arrival_thresholds(0.01, 3.0);   // joint tolerance, wait budget
```

## Read head state

```cpp
const auto joint = robot.head().get_joint();
for (double p : joint.positions) {
    std::cout << p << ' ';
}
std::cout << '\n';
```

## See also

- [Head](../reference/head.md)
- [Arm Example](./arm.md): the full form of the same motion interface
