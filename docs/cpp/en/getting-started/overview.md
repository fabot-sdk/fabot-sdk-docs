---
title: Overview & Architecture
status: draft
description: Where the C++ SDK sits, capabilities and slots, the two API layers, the error model and thread constraints.
owner: fabot-core
updated: 2026-12-31
---

# Overview & Architecture

> This page pairs path-for-path with the [Python overview](../../python/getting-started/overview.md); the content here covers the C++ SDK.

The C++ SDK embeds in your application process and talks to the robot control plane over Zenoh native plus FlatBuffers. It shares one wire protocol, one slot model and one diagnostic-code table with the Python SDK.

## Where the SDK sits

```mermaid
flowchart LR
    App["Application<br/>(fabot::Robot)"] <-->|"Zenoh + FlatBuffers<br/>control plane 7557"| Manager["Robot control plane"]
    Manager --> Cap["Capability"]
    Manager --> Svc["Service"]
    Manager --> Skill["Skill"]
    Manager -.->|"shared-memory frame tree"| App
```

A capability is a domain feature unit on the robot, installed into a slot; the SDK provides a strongly typed proxy per slot. There are 5 skills, reached through `robot.skills()`: `frame_align`, `voice_aiui`, `joystick_teleop`, `vr_teleop` and `dataset_record`. There is 1 strategy, `robot.strategies().recovery_strategy()`. The public services are `ros2`, `obs_collector`, `host`, `tf`, `urdf`, `kinematics`, `inex`, `media`, `mediamtx`, `rmw_zenohd`, `time_sync`, `vr_video`, `ocs2` and `xrt`. The runtime environment is `robot.environments().ros2()`.

## Capabilities, slots and proxies

15 capability modules across 23 slots. Slots are **methods**, not properties:

```cpp
if (robot.has_adapter("left_arm")) {
    const auto state = robot.left_arm().get_joint();
}
```

| Module | Accessor |
|--------|----------|
| Body | `robot.body()` |
| Arm | `robot.left_arm()` / `robot.right_arm()` |
| Arms | `robot.arms()` |
| Hand | `robot.left_hand()` / `robot.right_hand()` |
| Gripper | `robot.left_gripper()` / `robot.right_gripper()` |
| Head | `robot.head()` |
| Chassis | `robot.chassis()` |
| Motion | `robot.motion()` |
| Power | `robot.power_1()` / `robot.power_2()` |
| IO | `robot.io()` |
| Camera | `robot.head_camera()` and four more |
| Screen | `robot.screen()` |
| Light | `robot.light()` |
| Voice | `robot.voice()` |
| Lift | `robot.lift()` |

Joystick and VR teleoperation now go through `robot.skills().joystick_teleop()` / `robot.skills().vr_teleop()`, see [joystick_teleop](../reference/skills/joystick_teleop.md) and [vr_teleop](../reference/skills/vr_teleop.md). The old capability slot is described in [teleop](../reference/teleop.md).

The full list and the shared proxy skeleton are in the [C++ API Reference Overview](../index.md).

## Robot-wide entries

| Entry | Meaning |
|-------|---------|
| `robot.status()` | `RobotStatus`: run state `mode` / `health`, plus slot status bags |
| `robot.info()` | `RobotInfo`: `system_version`, capability slots, nameplate, bill of materials, wiring, model-resource summary |
| `fabot::Robot::sdk_version()` | SDK version on this machine (static method) |
| `robot.estop().status()` | E-stop latch |
| `robot.urdf().load()` | Load the current URDF on demand, see [Model Resources Urdf](../reference/services/urdf.md) |
| `robot.workload()` / `robot.modules()` | [Workload and module controls](../reference/manager.md#workload) |
| `robot.frames()` | Client frame tree; still present |
| `robot.skills()` | `frame_align`, `voice_aiui`, [`joystick_teleop`](../reference/skills/joystick_teleop.md), [`vr_teleop`](../reference/skills/vr_teleop.md), [`dataset_record`](../reference/skills/dataset_record.md) |
| `robot.strategies().recovery_strategy()` | E-stop recovery configuration |
| `robot.scenarios()` | Versioned scenario library and confirmed deployments, see [Scenarios](../reference/scenarios.md) |
| `robot.manager()` | Supervisor snapshots, online sessions, unit and whole-deployment control, see [Manager](../reference/manager.md) |
| `robot.configuration()` | Typed whole-robot configuration (`RobotConfig` / `SlotBinding`) and motion/camera forwarding, see [Robot Configuration (Configuration)](../reference/configuration.md) |
| `robot.services()` | `ros2`, `obs_collector`, [host](../reference/services/host.md), [tf](../reference/services/tf.md), [urdf](../reference/services/urdf.md), [kinematics](../reference/services/kinematics.md), `ocs2`, [`xrt`](../reference/services/xrt.md), [`inex`](../reference/services/inex.md), [`media`](../reference/services/media.md), [`mediamtx`](../reference/services/mediamtx.md), [`rmw_zenohd`](../reference/services/rmw_zenohd.md), [`time_sync`](../reference/services/time_sync.md), [`vr_video`](../reference/services/vr_video.md). Log history is `obs_collector().query_logs(...)`, the observability store is `get_store()`, and handle status is `status()` |
| `robot.environments().ros2()` | Runtime environment; config only |
| `robot.events().reset_pressed()` | Long press of the reset button |

## Two API layers

| Layer | API | Meaning |
|-------|-----|---------|
| Product | `fabot::Robot` and the slot proxies | Synchronous, strongly typed — **use this day to day** |
| Transport | `fabot::client::SystemClient` / `SlotHandle` | Returns `Future<Result<T>>`; use it to get diagnostic codes |

## Error model

Product-layer failures throw `std::runtime_error` (message only); the transport layer returns `Result<T>` (full `code` / `category`). See [Error Handling](../usage/diagnostics/errors.md).

## Threading

Event and channel callbacks run on the client I/O thread, and calling any synchronous API there throws `std::logic_error`. See [Commands and Long-Running Operations](../usage/basics/commands-operations.md).

## Relationship to Python

Both SDKs share one version line and the same mechanisms; the differences are in calling form. The item-by-item comparison is in [Migrating from Python](../usage/testing/migration.md).

## See also

- [C++ API Reference Overview](../index.md)
- [Your First C++ Program](./quickstart.md)
- [Migrating from Python](../usage/testing/migration.md)
