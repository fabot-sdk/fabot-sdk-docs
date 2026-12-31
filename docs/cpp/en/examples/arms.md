---
title: Dual Arms Example
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Dual Arms Example

Dual-arm coupling, admittance drag and synchronised trajectories through `robot.arms()`.

> This page pairs with the [Python example](../../python/reference/arms.md). The full API table is in [Dual Arms Example](../reference/arms.md).

## Read state and switch modes

```cpp
auto& arms = robot.arms();

const auto state = arms.get_joint();
std::cout << state.left->positions.size() << ' '
          << state.right->positions.size() << '\n';

arms.set_mode(fabot::arms::ArmsMode::COUPLED);
arms.set_impedance(fabot::arms::ImpedanceMode::LOW);
const auto impedance = arms.get_impedance();
std::cout << "impedance mode active\n";
```

## Dual-arm pose servo

```cpp
fabot::types::Pose3d left_pose;
left_pose.x = 0.35; left_pose.z = 0.45; left_pose.qw = 1.0;
fabot::types::Pose3d right_pose = left_pose;
right_pose.y = -0.2;

arms.servo_pose(left_pose, right_pose);
arms.servo_pose(left_pose, right_pose, "left_tip", "right_tip");
```

## Synchronised trajectory

```cpp
fabot::arms::JointMove move;
move.target = std::make_unique<fabot::arms::DualJoints>();
move.target->left = std::make_unique<fabot::types::JointPositions>();
move.target->right = std::make_unique<fabot::types::JointPositions>();
move.target->left->positions = {0.0, -0.4, 0.0, -1.0, 0.0, 0.8, 0.0};
move.target->right->positions = {0.0, -0.4, 0.0, -1.0, 0.0, 0.8, 0.0};
move.mode = fabot::types::TimingMode::DURATION;
move.duration = 3.0;

auto op = arms.move_joint(move);
```

## Cartesian stiffness

```cpp
const auto stiffness = robot.arms().get_cartesian_impedance();
```

## See also

- [Arms](../reference/arms.md): interface and default timeouts
- [Commands and Long-Running Operations](../usage/basics/commands-operations.md): queueing and cancellation
