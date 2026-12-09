---
title: 运动示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 运动示例

全身运动体制、关节与位姿目标、回零与预设，入口是 `robot.motion()`。`MotionMode` 是控制体制，与 `robot.state()` 的运行状态不是一回事。

> 本页与 [Python 示例](../../python/reference/motion.md) 逐项对应。接口全表见 [运动示例](../reference/motion.md)。

## 查询与切换控制体制

```cpp
const auto mode = robot.motion().get_mode();
std::cout << static_cast<int>(mode) << '\n';

// 切到 MOVEJ 体制；这个命令比其他命令慢，默认 7000 ms
robot.motion().set_mode(fabot::motion::MotionMode::MOVEJ);
```

## 回零

```cpp
fabot::motion::Home home;
auto op = robot.motion().move_home(home);
auto snapshot = op.get();
```

## 全身关节目标

```cpp
fabot::motion::JointMove move;
move.target = std::make_unique<fabot::types::JointPositions>();
move.target->positions = {0.0, 0.0, 0.0, -0.3, 0.0, 0.6, 0.0};
move.mode = fabot::types::TimingMode::DURATION;
move.duration = 3.0;

auto op = robot.motion().move_joint(move);
```

## 质心与全身控制状态

```cpp
const auto com = robot.motion().get_center_of_mass();
const auto wbc = robot.motion().get_wbc_state();
std::cout << "com z=" << com.z << '\n';
```

## 相关

- [运动 Motion](../reference/motion.md)
- [状态、故障与生命周期](../usage/data/status-faults.md)：运行状态与健康度
