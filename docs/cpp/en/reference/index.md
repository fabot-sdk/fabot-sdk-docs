---
title: C++ API Reference Overview
status: draft
description: An overview of the fabot C++ SDK (fabot::Robot) API reference — 24 slot proxies across 16 capability modules, the skills / strategies / services / environments entries, typed configuration and mock, plus the shared proxy skeleton.
owner: fabot-core
updated: 2026-12-09
---

# C++ API Reference Overview

This reference covers every public C++ SDK interface. The entries mirror Python's:

| Entry | Form | Count | Access |
|-------|------|-------|--------|
| Capability | A robot-side domain feature unit installed in a slot | 16 modules / 24 slots | `robot.<slot>()` |
| Skill | A higher-level semantic unit built from several capabilities | 2 | `robot.skills().<name>()` |
| Strategy | A switchable robot-side behaviour policy | 1 | `robot.strategies().<name>()` |
| Service | A resident robot process exposing lifecycle and config | 4 | `robot.services().<name>()` |
| Environment | A config-only runtime domain | 1 | `robot.environments().<name>()` |

Plus the non-slot robot entry `fabot::Robot` (connection, state, e-stop, logs, metrics, events, frames, config) and typed configuration via `RobotConfig` / `SlotBinding`.

:::note Relationship to Python
Both SDKs share one version line and largely the same type and method names. The C++-specific trade-offs (`Result` / `Future`, request objects for motion, frames gaps) are collected in [Differences from Python](../usage/testing/migration.md); read that page before this one.
:::

## Find the page you need

| You want to | Go to |
|-------------|-------|
| Connect, set timeouts, wait for slots | [The Robot Facade](./robot.md) |
| Understand `Result` / `Future`, the error model, Operations and Channels | [Core Types](../usage/basics/commands-operations.md) |
| Look up enums and state / log / metric / self-check structs | [Core Types and Enums](./types.md) |
| Do coordinate transforms or write frames | [Frames](./frames.md) |
| Run the full flow without hardware | [Mock](../examples/mock.md) |
| Find a capability's methods, default timeouts and channels | The module pages below |
| Configure slot bindings, skill / service switches | [Skills, Services and Typed Configuration](../usage/configuration/services.md) |
| Port code from Python | [Differences from Python](../usage/testing/migration.md) |

## Capability modules

Capabilities are reached through `Robot`'s slot accessors, each returning a reference to its proxy. One capability can occupy several slots (left and right arm, dual power, five cameras), and each slot is an independent instance of the same API.

### Motion and actuation

| Module | Slot accessors | Capability id | Page |
|--------|----------------|---------------|------|
| Arm | `robot.left_arm()` / `robot.right_arm()` | `arm` | [Upper Body](./arm.md) |
| Arms | `robot.arms()` | `arms` | [Upper Body](./arm.md) |
| Body | `robot.body()` | `body` | [Upper Body](./arm.md) |
| Head | `robot.head()` | `head` | [Upper Body](./arm.md) |
| Motion | `robot.motion()` | `motion` | [Lower Body and Whole-Robot](./motion.md) |
| Chassis | `robot.chassis()` | `chassis` | [Lower Body and Whole-Robot](./motion.md) |
| Lift | `robot.lift()` | `lift` | [Lower Body and Whole-Robot](./motion.md) |
| Teleop | `robot.teleop()` | `teleop` | [Lower Body and Whole-Robot](./motion.md) |
| Gripper | `robot.left_gripper()` / `robot.right_gripper()` | `gripper` | [End Effectors](./gripper.md) |
| Hand | `robot.left_hand()` / `robot.right_hand()` | `hand` | [End Effectors](./gripper.md) |

### Perception modules

| Module | Slot accessors | Capability id | Page |
|--------|----------------|---------------|------|
| Camera | `robot.head_camera()` / `robot.chest_camera()` / `robot.waist_camera()` / `robot.left_wrist_camera()` / `robot.right_wrist_camera()` | `camera` | [Perception](./camera.md) |

### Human interaction and hardware

| Module | Slot accessors | Capability id | Page |
|--------|----------------|---------------|------|
| Voice | `robot.voice()` | `voice` | [Interaction](./screen.md) |
| Screen | `robot.screen()` | `screen` | [Interaction](./screen.md) |
| Light | `robot.light()` | `light` | [Interaction](./screen.md) |
| Power | `robot.power_1()` / `robot.power_2()` | `power` | [IO and Power](./io.md) |
| IO | `robot.io()` | `io` | [IO and Power](./io.md) |

## The shared proxy skeleton

Every capability proxy carries these members, so module pages do not repeat them:

| Member | Meaning |
|--------|---------|
| `handle()` | Constant reference to the underlying `fabot::client::SlotHandle` |
| `events()` | The slot's event entry, returning `<Cap>Events` by value |
| `health()` | `SlotHealth` aggregating lifecycle, health and standing faults (`is_usable` decides usability) |
| `get_lifecycle()` | `CapabilityLifecycleSnapshot`: lifecycle, health, whether PBIT completed |
| `get_slot_status()` | The instance's status bag `StatusBag` |
| `get_faults()` | The module's semantic fault bag |
| `self_check()` | Run IBIT on this slot, returning `SelfCheckReport` |
| `get_config()` / `set_config()` | JSON documents for the slot's configured domains |
| `ping()` | Runtime round-trip latency, returning `PingReport` |

These take an optional `fabot::client::CallOptions` (`self_check` / `ping` excepted, see their signatures); a zero timeout falls back to the client default — see [Core Types](../usage/basics/commands-operations.md).

## How to read a module page

Capability, skill, and platform-service reference pages now follow one skeleton:

1. **Header card**: capability id, slots, domain, version, resource lock, header path, and Command / Operation / Channel / status-bag counts.
2. **Core concepts and working model**: layers, units, preconditions, and boundary behavior, with one flowchart.
3. **Quick start**: a minimal example that calls real methods and checks the result.
4. **API quick index**: anchor links, kind badges, default timeouts, resource locks, and a one-line summary.
5. **Proxy properties** (optional): read-only identity or frame attributes. The section is omitted when there are none.
6. **Methods**: flat `###` headings when there are 10 or fewer; grouped sections with `####` method headings when there are more. The signature block is authoritative. Each Command shows a convenience overload and a request-struct overload. An Operation takes a request object only. Timeouts use `std::chrono::milliseconds`.
7. **Channels**: frames arrive through `on_frame`.
8. **Events**: module-specific events, plus shared `fault_changed`, `lifecycle_changed`, and wildcard `subscribe`.
9. **Types and enums**: each module type is defined once; method sections link back instead of repeating field tables.
10. **Status, faults, and resources**, then **See also**. This part states whether a status bag exists, names each resource and its policy (`queue` / `reject`), and lists typical faults.

Shared Proxy members are folded into a disclosure, not repeated under every method. Operation handles use `on_event`, `get`, and `cancel`. Field names follow the generated header members and are written in snake_case.

## Documented SDK baseline

This site documents **fabot-sdk 1.2.0-dev.16**. When a page and your installed package disagree, the installed headers win: `Robot::sdk_version()` and `FABOT_SDK_VERSION` in `<fabot/version.hpp>` report the actual version.

After adding or changing an interface, run `npm run check:api:cpp` to verify that every heading name in the docs really exists in the generated headers.
