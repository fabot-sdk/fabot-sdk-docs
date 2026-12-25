---
title: 头部示例
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 头部示例

头部俯仰与偏航、位姿运动与约束模式，入口是 `robot.head()`。

> 本页与 [Python 示例](../../python/reference/head.md) 逐项对应。接口全表见 [头部示例](../reference/head.md)。

## 关节角运动

```cpp
fabot::head::JointMove move;
move.target = std::make_unique<fabot::types::JointPositions>();
move.target->positions = {0.3, -0.2};          // 偏航 / 俯仰，单位弧度
move.mode = fabot::types::TimingMode::DURATION;
move.duration = 1.0;

auto op = robot.head().move_joint(move);
```

## 位姿运动

```cpp
fabot::head::PoseMove pose;
pose.target = std::make_unique<fabot::types::Pose3d>();
pose.target->qw = 1.0;
pose.mode = fabot::types::TimingMode::DURATION;
pose.duration = 1.0;

auto op = robot.head().move_pose(pose);
```

## 调整到位阈值

```cpp
robot.head().set_arrival_thresholds(0.01, 3.0);   // 关节容差、等待预算
```

## 读头部状态

```cpp
const auto joint = robot.head().get_joint();
for (double p : joint.positions) {
    std::cout << p << ' ';
}
std::cout << '\n';
```

## 位姿与速度伺服

```cpp
fabot::types::Pose3d pose;
pose.y = 0.1; pose.qw = 1.0; pose.frame_id = "base_link";
robot.head().servo_pose(pose, "head_link2");
robot.head().servo_pose_relative(0.0, 0.0, 0.01);

fabot::types::Vector3d zero;
robot.head().servo_twist(zero, zero);
```

## 相关

- [头部 Head](../reference/head.md)
- [机械臂示例](./arm.md)：同类运动接口的完整写法
