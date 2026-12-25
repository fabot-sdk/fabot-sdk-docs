---
title: 躯干示例
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 躯干示例

躯干关节、腰部位姿与速度伺服，入口是 `robot.body()`。

> 本页与 [Python 示例](../../python/reference/body.md) 逐项对应。接口全表见 [躯干示例](../reference/body.md)。

## 腰部位姿运动

```cpp
fabot::body::WaistMove waist;
waist.target = std::make_unique<fabot::body::WaistPose>();
waist.target->z = 0.05;              // 升降；x 平移，phi 俯仰（弧度）
waist.mode = fabot::types::TimingMode::DURATION;
waist.duration = 2.0;

auto op = robot.body().move_waist(waist);
```

## 腰部速度伺服

```cpp
// 升降 / 转向 / 俯仰
robot.body().servo_waist_twist(0.02, 0.0, 0.0);
```

## 读躯干状态

```cpp
const auto pose = robot.body().get_pose();
const auto joint = robot.body().get_joint();
std::cout << pose.z << " joints=" << joint.positions.size() << '\n';
```

## 订阅位姿流

```cpp
auto channel = robot.body().pose();
auto sub = channel.on_frame([](fabot::body::PoseChannelEvent event) {
    if (auto* frame = std::get_if<fabot::body::PoseChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## 位姿与速度伺服

```cpp
fabot::types::Pose3d pose;
pose.x = 0.05; pose.z = 0.10; pose.qw = 1.0; pose.frame_id = "base_link";
robot.body().servo_pose(pose, "tool_tip");

fabot::types::Vector3d zero;
robot.body().servo_twist(zero, zero);
```

## 相关

- [躯干 Body](../reference/body.md)
- [时间基准与坐标系约定](../usage/basics/conventions.md)：单位与朝向
