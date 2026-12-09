---
title: Motion Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Motion Example

Whole-body motion regime, joint and pose targets, homing and presets through `robot.motion()`. `MotionMode` is the control regime — not the run state from `robot.state()`.

> This page pairs with the [Python example](../../python/reference/motion.md). The full API table is in [Motion Example](../reference/motion.md).

## Query and switch the regime

```cpp
const auto mode = robot.motion().get_mode();
std::cout << static_cast<int>(mode) << '\n';

// Switch to MOVEJ; slower than other commands, 7000 ms by default
robot.motion().set_mode(fabot::motion::MotionMode::MOVEJ);
```

## Homing

```cpp
fabot::motion::Home home;
auto op = robot.motion().move_home(home);
auto snapshot = op.get();
```

## Whole-body joint target

```cpp
fabot::motion::JointMove move;
move.target = std::make_unique<fabot::types::JointPositions>();
move.target->positions = {0.0, 0.0, 0.0, -0.3, 0.0, 0.6, 0.0};
move.mode = fabot::types::TimingMode::DURATION;
move.duration = 3.0;

auto op = robot.motion().move_joint(move);
```

## Centre of mass and whole-body control state

```cpp
const auto com = robot.motion().get_center_of_mass();
const auto wbc = robot.motion().get_wbc_state();
std::cout << "com z=" << com.z << '\n';
```

## See also

- [Motion](../reference/motion.md)
- [Status, Faults & Lifecycle](../usage/data/status-faults.md): run state versus health
