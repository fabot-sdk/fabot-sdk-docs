---
title: Usage Overview
status: draft
description: A guide to the C++ SDK's usage chapters — connection, commands and operations, events and channels, status and faults, configuration, mock and migrating from Python.
owner: fabot-core
updated: 2026-12-24
---

# Usage Overview

This chapter covers the mechanisms both SDKs share, and how they look in C++. It pairs path-for-path with [Python Usage](../../python/index.md).

## Chapter guide

### Basics

| Page | Contents |
|------|----------|
| [Connection and the Robot Entry](./basics/connection.md) | Both `connect` overloads, `wait_ready`, connection state, slot access |
| [Time Bases and Coordinate Conventions](./basics/conventions.md) | Units, poses, orientation, timestamps, joint order |
| [Commands and Long-Running Operations](./basics/commands-operations.md) | `Result` / `Future`, Operations, Channels, thread constraints |
| [Concurrency, Threading and Safety](./basics/concurrency-and-safety.md) | I/O-thread constraints, servo safety, idempotency and reconnects |

### Data and status

| Page | Contents |
|------|----------|
| [Events and Data Channels](./data/events-channels.md) | Subscription model, QoS, channel leases |
| [Status, Faults and Lifecycle](./data/status-faults.md) | The two `RobotState` axes, status bags, fault bags |
| [Frames and Transforms](./data/frames.md) | `FrameSystem` and the TF types |

### Errors and diagnostics

| Page | Contents |
|------|----------|
| [Error Handling](./diagnostics/errors.md) | `FabotError`, `ErrorCategory`, retries |
| [Text Catalogs](./diagnostics/catalogs.md) | No Catalogs in C++; the alternatives |
| [Self-check](./diagnostics/self-check.md) | IBIT and self-check reports |
| [Logs, Metrics and Observability](./diagnostics/observability.md) | Logs, metrics, freezes, observability store |

### Configuration, skills and services

| Page | Contents |
|------|----------|
| [Configuration Management](./configuration/configuration.md) | Untyped and typed config, CAS |
| [Skills and Extensions](./configuration/skills.md) | The six `robot.skills()` skills, including [frame alignment](../reference/skills/frame_align.md), [joystick teleoperation](../reference/skills/joystick_teleop.md), [VR teleoperation](../reference/skills/vr_teleop.md) and [dataset recording](../reference/skills/dataset_record.md) |
| [Platform Services](./configuration/services.md) | Start/stop and config for `ros2`, `obs_collector`, [host](../reference/services/host.md), [tf](../reference/services/tf.md), [urdf](../reference/services/urdf.md), `ocs2`, [`xrt`](../reference/services/xrt.md) |

### Testing and migration

| Page | Contents |
|------|----------|
| [Mock Testing](./testing/mock.md) | `Robot::mock()` and `MockBackend` |
| [Migrating from Python](./testing/migration.md) | The item-by-item differences |

## Relationship to Python

The mechanisms are identical: one wire protocol, one slot-resolution model, one diagnostic-code table. The differences are in calling form — C++ uses `Result` / `Future`, motion calls take request objects, and the sync layer throws without the code. The item-by-item comparison is in [Migrating from Python](./testing/migration.md).
