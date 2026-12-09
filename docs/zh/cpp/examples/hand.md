---
title: 灵巧手示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 灵巧手示例

多指开合度、关节与触觉阵列，入口是 `robot.left_hand()` / `robot.right_hand()`。

> 本页与 [Python 示例](../../python/reference/hand.md) 逐项对应。接口全表见 [灵巧手示例](../reference/hand.md)。

## 读各指开合度与触觉

```cpp
auto hand = robot.left_hand();

const auto opening = hand.get_opening();
for (double v : opening) {
    std::cout << v << ' ';
}
std::cout << '\n';

const auto tactile = hand.get_tactile();
// HandTactile 按指组织：thumb / index / middle / ring / pinky
```

## 关节运动

```cpp
fabot::hand::JointMove move;
move.target = std::make_unique<fabot::types::JointPositions>();
move.target->positions = {0.2, 0.2, 0.2, 0.2, 0.2};
move.mode = fabot::types::TimingMode::DURATION;
move.duration = 1.5;

auto op = hand.move_joint(move);
```

## 订阅触觉流

```cpp
auto channel = hand.tactile();
auto sub = channel.on_frame([](fabot::hand::TactileChannelEvent event) {
    if (auto* frame = std::get_if<fabot::hand::TactileChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## 相关

- [灵巧手 Hand](../reference/hand.md)
- [末端执行器](../index.md)
