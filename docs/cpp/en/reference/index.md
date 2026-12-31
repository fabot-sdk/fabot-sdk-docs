---
title: Reference Overview
status: draft
description: An overview of the fabot C++ SDK (fabot::Robot) API reference — 23 slot proxies across 15 capability modules, the skills / strategies / services / environments entries, typed configuration and mock, plus the shared proxy skeleton.
owner: fabot-core
updated: 2026-12-31
---

# Reference Overview

This reference covers every public C++ SDK interface, across five entry groups mirroring Python:

| Entry | Form | Public names | Access |
|-------|------|--------------|--------|
| Capability | A robot-side domain feature unit installed in a slot | 15 modules / 23 slots | `robot.<slot>()` |
| Skill | A higher-level semantic unit built from several capabilities | `frame_align`, `voice_aiui`, `joystick_teleop`, `vr_teleop`, `dataset_record` | `robot.skills().<name>()` |
| Strategy | E-stop recovery configuration | `recovery_strategy` | `robot.strategies().recovery_strategy()` |
| Service | A resident robot process | `ros2`, `obs_collector`, `host`, `tf`, `urdf`, `kinematics`, `ocs2`, `xrt`, `inex`, `media`, `mediamtx`, `rmw_zenohd`, `time_sync`, `vr_video` | `robot.services().<name>()` |
| Environment | A config-only runtime domain | `environments.ros2` | `robot.environments().ros2()` |

Plus the non-slot robot entry `fabot::Robot` (connection, `status()`, `info()`, e-stop, logs, metrics, events, `frames()`, `urdf()`, `kinematics()`), [Robot Configuration (Configuration)](./configuration.md) (`RobotConfig` / `SlotBinding`), [Scenarios](./scenarios.md), and [Manager](./manager.md). The SDK version is the static `fabot::Robot::sdk_version()`; the system version is `robot.info().system_version`.

:::note Relationship to Python
Both SDKs share one version line and largely the same type and method names. The C++-specific trade-offs (`Result` / `Future`, request objects for motion, frames gaps) are collected in [Differences from Python](../usage/testing/migration.md); read that page before this one.
:::

## Find the page you need

| You want to | Go to |
|-------------|-------|
| Connect, set timeouts, wait for slots | [Robot Entry](./robot.md) |
| Understand `Result` / `Future`, the error model, Operations and Channels | [Core Types](../usage/basics/commands-operations.md) |
| Look up enums and state / log / metric / self-check structs | [Types & Enums](./types.md) |
| Do coordinate transforms or write frames | [Frames](./frames.md) |
| Turn a diagnostic code into readable text | [Diagnostic Codes](./error-codes.md), [Catalogs](./catalogs.md) |
| Align several data streams by frame | [Frame Alignment (FrameAlign)](./skills/frame_align.md) |
| Record a dataset | [Dataset Record (DatasetRecord)](./skills/dataset_record.md) |
| Joystick teleoperation | [Joystick Teleop (JoystickTeleop)](./skills/joystick_teleop.md) |
| VR teleoperation | [VR Teleop (VrTeleop)](./skills/vr_teleop.md) |
| Transcribe speech, recognize intents, synthesize speech | [Voice AIUI (VoiceAiui)](./skills/voice_aiui.md) |
| Read the scenario library, preview and apply a deployment | [Scenarios](./scenarios.md) |
| Control workloads, modules and processes | [Manager](./manager.md) |
| Host diagnostics, staged motion settings and apply | [Host Service (Host)](./services/host.md) |
| Start / stop the ROS 2 service, use graph access and actions | [ROS 2 Service (Ros2)](./services/ros2.md) |
| Change observability quota and retention | [Observability Collector (ObsCollector)](./services/obs_collector.md) |
| Start or stop the XRT service | [Headset Receiver Service (Xrt)](./services/xrt.md) |
| Configure INEX monitoring and inspect diagnostics | [INEX](./services/inex.md) |
| Acquire a stream or manage the media relay | [Media](./services/media.md) / [MediaMTX](./services/mediamtx.md) |
| Check clock synchronization | [TimeSync](./services/time_sync.md) |
| Configure VR video or manage ROS 2 routing | [VR Video](./services/vr_video.md) / [RMW Zenoh](./services/rmw_zenohd.md) |
| Query or edit frame edges, tools, calibration and the dynamic stream | [Frame Service (Tf)](./services/tf.md) |
| Load the current URDF, prefetch meshes or watch model changes | [Model Service (Urdf)](./services/urdf.md), [Robot Entry · urdf](./robot.md#urdf) |
| Read-only FK/IK, motion limits, collision checks and trajectory preview | [Kinematics Service (Kinematics)](./services/kinematics.md) |
| Change the ROS 2 domain id or router ownership | [ROS 2 Environment (Ros2Environment)](./services/ros2_environment.md) |
| Run the full flow without hardware | [Mock](../examples/mock.md) |
| Find a capability's methods, default timeouts and channels | The module pages below |
| Configure slot bindings, skill / service switches, and motion settings | [Robot Configuration (Configuration)](./configuration.md), [Platform Services](../usage/configuration/services.md) |
| Port code from Python | [Differences from Python](../usage/testing/migration.md) |

## Capability module list

Capabilities are reached through `Robot`'s slot accessors, each returning a reference to its proxy. One capability can occupy several slots (left and right arm, dual power, five cameras), and each slot is an independent instance of the same API.

### Motion and actuation

| Module | Slot accessors | Capability id | Domain | Covers |
|--------|----------------|---------------|--------|--------|
| [Motion](./motion.md) | `robot.motion()` | `motion` | `motion` | Whole-body regime, joint / pose goals, homing and presets |
| [Chassis](./chassis.md) | `robot.chassis()` | `chassis` | `motion` | Velocity servo, map navigation, station navigation, parking / locking |
| [Lift](./lift.md) | `robot.lift()` | `lift` | `motion` | Height read/write, absolute and relative moves, homing and servo |
| [Arm](./arm.md) | `robot.left_arm()` / `robot.right_arm()` | `arm` | `motion` | Joint motion, end-effector poses, wrench and compliance |
| [Arms](./arms.md) | `robot.arms()` | `arms` | `motion` | Dual-arm coupling, impedance drag and synchronized paths |
| [Body](./body.md) | `robot.body()` | `body` | `motion` | Body joints, waist pose and velocity servo |
| [Head](./head.md) | `robot.head()` | `head` | `motion` | Head yaw / pitch, pose motion and constraint mode |
| [Gripper](./gripper.md) | `robot.left_gripper()` / `robot.right_gripper()` | `gripper` | `motion` | Opening, velocity / force limits and servo |
| [Hand](./hand.md) | `robot.left_hand()` / `robot.right_hand()` | `hand` | `motion` | Finger opening, joints and tactile arrays |

The old `teleop` capability slot is gone; see [Teleop](./teleop.md). Joystick and VR teleoperation now go through [`joystick_teleop`](./skills/joystick_teleop.md) / [`vr_teleop`](./skills/vr_teleop.md).

### Perception modules

| Module | Slot accessors | Capability id | Domain | Covers |
|--------|----------------|---------------|--------|--------|
| [Camera](./camera.md) | `robot.head_camera()` / `robot.chest_camera()` / `robot.waist_camera()` / `robot.left_wrist_camera()` / `robot.right_wrist_camera()` | `camera` | `perception` | Capture, calibration, imaging control and 15 streams |

### Interaction and hardware

| Module | Slot accessors | Capability id | Domain | Covers |
|--------|----------------|---------------|--------|--------|
| [Voice](./voice.md) | `robot.voice()` | `voice` | `interaction` | Microphone capture, speaker playback, volume and wake word |
| [Screen](./screen.md) | `robot.screen()` | `screen` | `screen` | Text, image and video display |
| [Light](./light.md) | `robot.light()` | `light` | `light` | Strip mode, colour, brightness and animation period |
| [Power](./power.md) | `robot.power_1()` / `robot.power_2()` | `power` | `power` | Energy, voltage, current, temperature and charging |
| [IO](./io.md) | `robot.io()` | `io` | `io` | GPIO line acquire, release, level I/O and chip inventory |

## Skills and platform services

These entries sit outside the slot system. They look like capability proxies but are not resolved through slot lookup. Each has an overview page plus one chapter per entity.

| Entry | Entities | Chapters |
|-------|----------|----------|
| Skills | [`frame_align`](./skills/frame_align.md) (frame alignment) / [`dataset_record`](./skills/dataset_record.md) (dataset recording) / [`joystick_teleop`](./skills/joystick_teleop.md) (joystick teleoperation) / [`vr_teleop`](./skills/vr_teleop.md) (VR teleoperation) / [`voice_aiui`](./skills/voice_aiui.md) (voice semantics) | [Skills Overview](./skills/index.md) |
| Strategies | `recovery_strategy` (e-stop recovery configuration) | [Platform Services Overview · Strategies](./services/index.md#strategies) |
| Platform services | [`host`](./services/host.md), [`ros2`](./services/ros2.md), [`obs_collector`](./services/obs_collector.md), [`ocs2`](./services/ocs2.md), [`xrt`](./services/xrt.md), [`inex`](./services/inex.md), [`media`](./services/media.md), [`mediamtx`](./services/mediamtx.md), [`rmw_zenohd`](./services/rmw_zenohd.md), [`time_sync`](./services/time_sync.md), [`vr_video`](./services/vr_video.md), [`tf`](./services/tf.md), [`urdf`](./services/urdf.md), [`kinematics`](./services/kinematics.md) | [Platform Services Overview](./services/index.md) |
| Runtime environment | `environments.ros2` (domain id / loopback isolation / router) | [ROS 2 Environment (Ros2Environment)](./services/ros2_environment.md) |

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
4. **API Quick Index**: fixed five columns (`Entry | Kind | Default Timeout | Resource | Description`), with anchor links and kind badges.
5. **Proxy Properties** (optional): read-only identity or frame attributes. The section is omitted when there are none.
6. **Methods**: always titled `Methods`, with Command vs. Operation distinguished by badges; flat `###` headings when there are 10 or fewer, grouped sections with `####` method headings when there are more. The signature block is authoritative. Each Command shows a convenience overload and a request-struct overload. An Operation takes a request object only. Timeouts use `std::chrono::milliseconds`.
7. **Channels**: frames arrive through `on_frame`.
8. **Events**: module-specific events, plus shared `fault_changed`, `lifecycle_changed`, and wildcard `subscribe`.
9. **Types and enums**: each module type is defined once; method sections link back instead of repeating field tables.
10. **Status, faults, and resources**, then **See also**. This part states whether a status bag exists, names each resource and its policy (`queue` / `reject`), and lists typical faults.

Shared Proxy members are folded into a disclosure, not repeated under every method. Operation handles use `on_event`, `get`, and `cancel`. Field names follow the generated header members and are written in snake_case.

## Documented SDK baseline

This site documents **fabot-sdk 1.2.0-alpha.5**. When a page and your installed package disagree, the installed headers win: `Robot::sdk_version()` and `FABOT_SDK_VERSION` in `<fabot/version.hpp>` report the actual version.

After adding or changing an interface, run `npm run check:api:cpp` to verify that every heading name in the docs really exists in the generated headers.
