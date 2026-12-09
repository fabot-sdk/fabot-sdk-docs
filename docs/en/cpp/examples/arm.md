---
title: Arm Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Arm Example

Drive the left or right arm through joint and end-effector pose motion, and subscribe to its state stream. Motion Operations take a request object only — the main calling-form difference from Python.

> This page pairs with the [Python example](../../python/reference/arm.md). The full API table is in [Arm Example](../reference/arm.md).

## Enable and move joints

```cpp
auto left = robot.left_arm();

if (!left.get_enable()) {
    left.set_enable(true);
}

fabot::arm::JointMove move;
move.target = std::make_unique<fabot::types::JointPositions>();
move.target->positions = {0.0, -0.5, 0.0, -1.2, 0.0, 1.0, 0.0};
move.mode = fabot::types::TimingMode::DURATION;
move.duration = 2.0;
move.wait_timeout = 10.0;

auto op = left.move_joint(move);
auto snapshot = op.get();
while (!snapshot.is_terminal()) {
    std::this_thread::sleep_for(std::chrono::milliseconds{100});
    snapshot = op.get();
}
if (snapshot.state != fabot::client::codegen::OperationState::Succeeded) {
    std::cerr << "move failed\n";
}
```

## Move to an end-effector pose

```cpp
fabot::arm::PoseMove pose;
pose.target = std::make_unique<fabot::types::Pose3d>();
pose.target->x = 0.3;
pose.target->y = 0.0;
pose.target->z = 0.4;
pose.target->qw = 1.0;
pose.target->frame_id = "arm_base";
pose.position_tolerance = 0.01;
pose.mode = fabot::types::TimingMode::DURATION;
pose.duration = 3.0;

auto op = robot.right_arm().move_pose(pose);
```

## Read the wrench and use compliance

```cpp
const auto wrench = robot.right_arm().get_wrench();
std::cout << wrench.force.x << ' ' << wrench.force.y << ' ' << wrench.force.z << '\n';

robot.right_arm().set_compliance_mask(std::vector<double>{1.0, 1.0, 0.0, 0.0, 0.0, 0.0});
robot.right_arm().set_compliance_linear_limit(0.02);
```

## Subscribe to the joint stream

```cpp
auto channel = robot.left_arm().joint();          // Latest by default
auto sub = channel.on_frame([](fabot::arm::JointChannelEvent event) {
    if (auto* frame = std::get_if<fabot::arm::JointChannelFrame>(&event)) {
        // frame->payload.positions
    }
});
// dropping sub unsubscribes; close explicitly before leaving
channel.close();
```

## See also

- [Arm](../reference/arm.md): the full interface and default timeouts
- [Commands and Long-Running Operations](../usage/basics/commands-operations.md): Operation semantics
- [Events and Data Channels](../usage/data/events-channels.md): channel subscription
