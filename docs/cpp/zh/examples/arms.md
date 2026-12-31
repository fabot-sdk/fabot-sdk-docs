---
title: 双臂示例
status: draft
owner: fabot-core
updated: 2026-12-31
---

# 双臂示例

双臂耦合、导纳拖拽与同步轨迹，入口是 `robot.arms()`。

> 本页与 [Python 示例](../../python/reference/arms.md) 逐项对应。接口全表见 [双臂示例](../reference/arms.md)。

## 读双臂状态并切换模式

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

## 双臂位姿伺服

```cpp
fabot::types::Pose3d left_pose;
left_pose.x = 0.35; left_pose.z = 0.45; left_pose.qw = 1.0;
fabot::types::Pose3d right_pose = left_pose;
right_pose.y = -0.2;

arms.servo_pose(left_pose, right_pose);
arms.servo_pose(left_pose, right_pose, "left_tip", "right_tip");
```

## 同步轨迹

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

## 笛卡尔刚度

```cpp
const auto stiffness = robot.arms().get_cartesian_impedance();
```

## 相关

- [双臂 Arms](../reference/arms.md)：接口与默认超时
- [命令与长时操作](../usage/basics/commands-operations.md)：排队与取消
