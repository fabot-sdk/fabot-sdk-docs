---
title: Examples Index
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Examples Index

These are the C++ examples organised by capability, page-for-page with the [Python examples](../../python/index.md). Each is a complete snippet you can drop into `main.cpp`, assuming the CMake project already resolves `find_package(fabot_sdk)` (see [Installing the C++ SDK](../getting-started/install.md)).

Connection convention: swap `127.0.0.1` for the robot's address when the control plane is on another host; the port defaults to 7557.

```cpp
auto result = fabot::Robot::connect("127.0.0.1", 7557).get();
if (!result) {
    return 1;
}
auto robot = std::move(result.value());
robot.wait_ready();
// …
robot.close();
```

## Available examples

| Topic | Page |
|-------|------|
| Whole robot: e-stop and fault events | [robot.md](./robot.md) |
| Chassis | [chassis.md](./chassis.md) |
| Whole-body motion | [motion.md](./motion.md) |
| Arm | [arm.md](./arm.md) |
| Dual arms | [arms.md](./arms.md) |
| Torso | [body.md](./body.md) |
| Gripper | [gripper.md](./gripper.md) |
| Hand | [hand.md](./hand.md) |
| Head | [head.md](./head.md) |
| Screen | [screen.md](./screen.md) |
| Light | [light.md](./light.md) |
| Power | [power.md](./power.md) |
| Lift | [lift.md](./lift.md) |
| Camera | [camera.md](./camera.md) |
| Voice | [voice.md](./voice.md) |
| Teleop | [teleop.md](./teleop.md). The old capability slot is gone; the current entries are [joystick_teleop](../reference/skills/joystick_teleop.md) / [vr_teleop](../reference/skills/vr_teleop.md) |
| IO | [io.md](./io.md) |
| Frames | [frames.md](./frames.md) |
| Mock | [mock.md](./mock.md) |
| Configuration | [configuration.md](./configuration.md) |
