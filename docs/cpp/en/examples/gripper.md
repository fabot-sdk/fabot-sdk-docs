---
title: Gripper Example
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Gripper Example

Opening, velocity and force limits, and servo through `robot.left_gripper()` / `robot.right_gripper()`.

> This page pairs with the [Python example](../../python/reference/gripper.md). The full API table is in [Gripper Example](../reference/gripper.md).

## Set limits then open/close

```cpp
auto gripper = robot.left_gripper();

gripper.set_velocity_limit(0.1);
gripper.set_force_limit(20.0);

fabot::gripper::OpeningMove move;
move.target = 0.8;                 // required; pass 0.0 to close fully
move.wait_timeout = 5.0;
auto op = gripper.move_opening(move);
```

## Opening servo

```cpp
gripper.servo_opening(0.5);
const auto opening = gripper.get_opening();
std::cout << opening << '\n';
```

## Subscribe to the opening stream

```cpp
auto channel = gripper.opening();
auto sub = channel.on_frame([](fabot::gripper::OpeningChannelEvent event) {
    if (auto* frame = std::get_if<fabot::gripper::OpeningChannelFrame>(&event)) {
        // frame->payload
    }
});
```

:::note Scale depends on the model
The range of `target` is defined by the gripper model. Read `get_opening()` once to learn the scale before commanding.
:::

## See also

- [Gripper](../reference/gripper.md)
- [End Effectors](../index.md): gripper versus hand
