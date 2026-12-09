---
title: Overview & Architecture
status: draft
description: Where the C++ SDK sits, capabilities and slots, the two API layers, the error model and thread constraints.
owner: fabot-core
updated: 2026-12-09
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

A capability is a domain feature unit on the robot, installed into a slot; the SDK provides a strongly typed proxy per slot. A skill combines several capabilities into a higher-level unit reached through `robot.skills()`. A platform service is a resident robot process the SDK only manages at the lifecycle and config level.

## Capabilities, slots and proxies

16 capability modules across 24 slots. Slots are **methods**, not properties:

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
| Teleop | `robot.teleop()` |
| Lift | `robot.lift()` |

The full list and the shared proxy skeleton are in the [C++ API Reference Overview](../index.md).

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
