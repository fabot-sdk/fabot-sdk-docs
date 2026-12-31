---
title: Arm Example
status: draft
owner: fabot-core
updated: 2026-12-30
---

# Arm Example

Drive the left or right arm through joint and end-effector pose motion, and subscribe to its state stream. Motion Operations take a request object only — the main calling-form difference from Python.

> This page pairs with the [Python example](../../python/reference/arm.md). The full API table is in [Arm Example](../reference/arm.md).

## Enable and move joints

> This example requires a driver that supports enable control. Both Rokae arms reject `get_enable` and `set_enable`. Do not run this enable sequence on those models.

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

Left and right arms share the mask, force setpoint, stroke limits, zeroing, and surface-tracking settings. Older controllers return `NotSupported` for the new APIs below.

```cpp
const auto status = robot.left_arm().get_compliance_status();
robot.left_arm().set_surface_tracking(false, 0.0);
const auto stiffness = robot.left_arm().get_cartesian_impedance();

fabot::types::Pose3d start;
start.x = 0.30; start.y = 0.10; start.z = 0.40; start.qw = 1.0; start.frame_id = "arm_base";
fabot::types::Pose3d end = start;
end.x = 0.32;
fabot::types::Point3d mid;
mid.x = 0.31; mid.y = 0.12; mid.z = 0.40;

fabot::arm::CompliancePathMove path;
path.waypoints.push_back(std::make_unique<fabot::types::Pose3d>(start));
path.waypoints.push_back(std::make_unique<fabot::types::Pose3d>(end));
path.kinds = {fabot::arm::CompliancePathKind::LINE, fabot::arm::CompliancePathKind::ARC};
path.via.push_back(std::make_unique<fabot::types::Point3d>(mid));
auto op = robot.left_arm().move_compliance_path(path);

auto applied = robot.left_arm().servo_pose(start, "tool_tip");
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

## Admittance drag

The call affects this arm only. `DISABLED` restores position control. `LOW` and `HIGH` select joint-impedance drag; on the current controller both read back as `HIGH`.

```cpp
using fabot::arms::ImpedanceMode;
auto mode = robot.left_arm().get_impedance();
robot.left_arm().set_impedance(ImpedanceMode::LOW);
robot.left_arm().set_impedance(ImpedanceMode::DISABLED);
```

## See also

- [Arm](../reference/arm.md): the full interface and default timeouts
- [Commands and Long-Running Operations](../usage/basics/commands-operations.md): Operation semantics
- [Events and Data Channels](../usage/data/events-channels.md): channel subscription
