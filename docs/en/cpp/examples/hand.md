---
title: Hand Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Hand Example

Per-finger opening, joints and tactile arrays through `robot.left_hand()` / `robot.right_hand()`.

> This page pairs with the [Python example](../../python/reference/hand.md). The full API table is in [Hand Example](../reference/hand.md).

## Read per-finger opening and tactile data

```cpp
auto hand = robot.left_hand();

const auto opening = hand.get_opening();
for (double v : opening) {
    std::cout << v << ' ';
}
std::cout << '\n';

const auto tactile = hand.get_tactile();
// HandTactile is organised per finger: thumb / index / middle / ring / pinky
```

## Joint motion

```cpp
fabot::hand::JointMove move;
move.target = std::make_unique<fabot::types::JointPositions>();
move.target->positions = {0.2, 0.2, 0.2, 0.2, 0.2};
move.mode = fabot::types::TimingMode::DURATION;
move.duration = 1.5;

auto op = hand.move_joint(move);
```

## Subscribe to the tactile stream

```cpp
auto channel = hand.tactile();
auto sub = channel.on_frame([](fabot::hand::TactileChannelEvent event) {
    if (auto* frame = std::get_if<fabot::hand::TactileChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## See also

- [Hand](../reference/hand.md)
- [End Effectors](../index.md)
