---
title: Lift Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Lift Example

Height read/write, absolute and relative motion, homing and servo through `robot.lift()`.

> This page pairs with the [Python example](../../python/reference/lift.md). The full API table is in [Lift Example](../reference/lift.md).

## Home after checking usability

```cpp
if (!robot.lift().health().is_usable) {
    std::cerr << "lift not usable\n";
    return 1;
}

fabot::lift::HomeMove home;
auto op = robot.lift().move_home(home);
op.get();                                  // wait for a terminal state
```

## Absolute and relative motion

```cpp
fabot::lift::HeightMove move;
move.target = 0.35;                        // target height in metres
move.wait_timeout = 20.0;
auto op = robot.lift().move_height(move);

fabot::lift::HeightMove relative = move;
relative.target = 0.05;                    // +0.05 from the current height
auto op2 = robot.lift().move_height_relative(relative);
```

## Velocity limit and servo

```cpp
robot.lift().set_velocity_limit(0.05);
robot.lift().servo_height(0.4);
```

## Subscribe to the height stream

```cpp
auto channel = robot.lift().height();
auto sub = channel.on_frame([](fabot::lift::HeightChannelEvent event) {
    if (auto* frame = std::get_if<fabot::lift::HeightChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## See also

- [Lift](../reference/lift.md)
- [Troubleshooting](../troubleshooting.md): what to check when the lift will not move
