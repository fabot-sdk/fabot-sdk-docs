---
title: Torso Example
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Torso Example

Torso joints, waist pose and velocity servo through `robot.body()`.

> This page pairs with the [Python example](../../python/reference/body.md). The full API table is in [Torso Example](../reference/body.md).

## Waist pose motion

```cpp
fabot::body::WaistMove waist;
waist.target = std::make_unique<fabot::body::WaistPose>();
waist.target->z = 0.05;              // lift; x shifts, phi pitches (radians)
waist.mode = fabot::types::TimingMode::DURATION;
waist.duration = 2.0;

auto op = robot.body().move_waist(waist);
```

## Waist velocity servo

```cpp
// lift / turn / pitch
robot.body().servo_waist_twist(0.02, 0.0, 0.0);
```

## Read torso state

```cpp
const auto pose = robot.body().get_pose();
const auto joint = robot.body().get_joint();
std::cout << pose.z << " joints=" << joint.positions.size() << '\n';
```

## Subscribe to the pose stream

```cpp
auto channel = robot.body().pose();
auto sub = channel.on_frame([](fabot::body::PoseChannelEvent event) {
    if (auto* frame = std::get_if<fabot::body::PoseChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## Pose and velocity servo

```cpp
fabot::types::Pose3d pose;
pose.x = 0.05; pose.z = 0.10; pose.qw = 1.0; pose.frame_id = "base_link";
robot.body().servo_pose(pose, "tool_tip");

fabot::types::Vector3d zero;
robot.body().servo_twist(zero, zero);
```

## See also

- [Body](../reference/body.md)
- [Time Bases and Coordinate Conventions](../usage/basics/conventions.md): units and orientation
