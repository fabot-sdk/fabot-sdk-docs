---
title: Reference Overview
status: draft
description: "Python API reference overview: every public interface — Capability (15 modules / 23 slots via robot.<slot>), Skills (camera_sync, frame_align, voice_aiui, joystick_teleop, vr_teleop, dataset_record), strategy recovery_strategy, services (ros2, obs_collector, host, tf, urdf, ocs2, xrt) and the environments.ros2 runtime; plus the slot-less Robot entry and two client-side tools, Catalogs and the frames API."
owner: fabot-core
updated: 2026-12-25
---

# Reference Overview

This reference covers every public Python interface in the SDK, across three kinds of entry:

| Entry | Shape | Public names | Reached through |
|-------|-------|--------------|-----------------|
| Capability | A domain feature unit on the robot, installed on a slot | 15 modules / 23 slots | `robot.<slot>` |
| Skill | A higher-level semantic unit composed over several capabilities | `camera_sync`, `frame_align`, `voice_aiui`, `joystick_teleop`, `vr_teleop`, `dataset_record` | `robot.skills.<name>` |
| Strategy | E-stop recovery configuration | `recovery_strategy` | `robot.strategies.recovery_strategy` |
| Platform service | A long-running process on the robot | `ros2`, `obs_collector`, `host`, `tf`, `urdf`, `ocs2`, `xrt` | `robot.services.<name>` |
| Runtime environment | Config only | `environments.ros2` | `robot.environments.ros2` |

Plus robot-wide entries that occupy no slot: `Robot` itself (connection, `status()`, `info()`, e-stop, logs, metrics, events, `frames`, `urdf`, `align`, `scenarios`, `strategies`, robot config), and two client-side helpers — the `Catalogs` text catalog and the frame API.

## Find the page for the task

| What you want to do | Go to |
|---------------------|-------|
| Connect, set timeouts, wait for slots | [Robot Entry](./robot.md) |
| Look up a capability's methods, parameter defaults and return fields | The module page in the tables below |
| Tell Commands, Operations, channels and events apart | [Commands & Operations](../usage/basics/commands-operations.md), [Events & Data Channels](../usage/data/events-channels.md) |
| Capture one instant across several cameras | [Multi-camera Sync CameraSync](./skills/camera_sync.md) |
| Align several data streams by frame | [Frame Alignment FrameAlign](./skills/frame_align.md) |
| Transcribe speech, recognize intents, synthesize speech | [Voice Semantics VoiceAiui](./skills/voice_aiui.md) |
| Joystick teleoperation | [Joystick Teleop](./skills/joystick_teleop.md) |
| VR teleoperation | [VR Teleop](./skills/vr_teleop.md) |
| Record a dataset | [Dataset Record](./skills/dataset_record.md) |
| Start or stop the XRT service | [XRT](./services/xrt.md) |
| Read the scenario library, preview and apply a deployment | [Robot Entry · scenarios](./robot.md#scenarios) |
| Start / stop the ROS 2 service, use graph access and actions | [ROS 2 Service Ros2](./services/ros2.md) |
| Change observability quota and retention | [Observability Collector ObsCollector](./services/obs_collector.md) |
| Host diagnostics, staged motion settings and apply | [Host Service](./services/host.md) |
| Query or edit frame edges, tools, calibration and the dynamic stream | [Frame Service Tf](./services/tf.md) |
| Load the current URDF on demand | [Model Resources Urdf](./services/urdf.md) |
| Change the ROS 2 domain id or router ownership | [Runtime Environment Ros2Environment](./services/ros2_environment.md) |
| Turn a diagnostic code into readable text | [Diagnostic Code Reference](./error-codes.md), [Catalogs](./catalogs.md) |
| Do frame math or read extrinsics | [Frame API](./frames.md), [Frames & Transforms](./frames.md) |
| Build a `Pose3d` / `Twist3d` / `JointPositions` request | [Common Types & Enums](./types.md) |

## Capability module list

Capabilities are reached through slot properties on `robot`. One capability can be installed in several slots (left and right arm, two power rails, five cameras), and each slot is an independent instance of the same API. `robot.slots` is a dict keyed by slot id whose values are the very same objects as the slot properties.

### Motion and actuation

| Module | Slots | Capability id | Domain | Covers |
|--------|-------|---------------|--------|--------|
| [Motion](./motion.md) | `robot.motion` | `motion` | `motion` | Whole-body regime, joint / pose goals, homing and presets |
| [Chassis](./chassis.md) | `robot.chassis` | `chassis` | `motion` | Velocity servo, map navigation, station navigation, parking / locking |
| [Arm](./arm.md) | `robot.left_arm` / `robot.right_arm` | `arm` | `motion` | Joint motion, end-effector poses, wrench and compliance |
| [Arms](./arms.md) | `robot.arms` | `arms` | `motion` | Dual-arm coupling, impedance drag and synchronized paths |
| [Body](./body.md) | `robot.body` | `body` | `motion` | Body joints, waist pose and velocity servo |
| [Head](./head.md) | `robot.head` | `head` | `motion` | Head yaw / pitch, pose motion and constraint mode |
| [Gripper](./gripper.md) | `robot.left_gripper` / `robot.right_gripper` | `gripper` | `motion` | Opening, velocity / force limits and servo |
| [Hand](./hand.md) | `robot.left_hand` / `robot.right_hand` | `hand` | `motion` | Finger opening, joints and tactile arrays |
| [Lift](./lift.md) | `robot.lift` | `lift` | `motion` | Height read/write, absolute and relative moves, homing and servo |

The old `teleop` capability slot is gone; see [Teleop](./teleop.md). Joystick and VR teleoperation now go through skills.

### Perception

| Module | Slots | Capability id | Domain | Covers |
|--------|-------|---------------|--------|--------|
| [Camera](./camera.md) | `robot.head_camera` / `robot.chest_camera` / `robot.waist_camera` / `robot.left_wrist_camera` / `robot.right_wrist_camera` | `camera` | `perception` | Capture, calibration, imaging control and 15 streams |

### Interaction and hardware

| Module | Slots | Capability id | Domain | Covers |
|--------|-------|---------------|--------|--------|
| [Voice](./voice.md) | `robot.voice` | `voice` | `interaction` | Microphone capture, speaker playback, volume and wake word |
| [Screen](./screen.md) | `robot.screen` | `screen` | `screen` | Text, image and video display |
| [Light](./light.md) | `robot.light` | `light` | `light` | Strip mode, colour, brightness and animation period |
| [Power](./power.md) | `robot.power_1` / `robot.power_2` | `power` | `power` | Energy, voltage, current, temperature and charging |
| [IO](./io.md) | `robot.io` | `io` | `io` | GPIO line acquire, release, level I/O and chip inventory |

## Skills and platform services

These entries sit outside the slot system. They look like capability proxies but are not resolved through slot lookup. Each has an overview page plus one chapter per entity.

| Entry | Entities | Chapters |
|-------|----------|----------|
| Skills | `camera_sync` (multi-camera sync) / `frame_align` (frame alignment) / `voice_aiui` (voice semantics) / [`joystick_teleop`](./skills/joystick_teleop.md) (joystick teleoperation) / [`vr_teleop`](./skills/vr_teleop.md) (VR teleoperation) / [`dataset_record`](./skills/dataset_record.md) (dataset recording) | [Skills Overview](./skills/index.md), [Frame alignment](./skills/frame_align.md) |
| Strategies | `recovery_strategy` (e-stop recovery configuration) | [Platform Services Overview](./services/index.md) |
| Platform services | [`ros2`](./services/ros2.md), [`obs_collector`](./services/obs_collector.md), [`host`](./services/host.md), [`tf`](./services/tf.md), [`urdf`](./services/urdf.md), `ocs2`, [`xrt`](./services/xrt.md) | [Platform Services Overview](./services/index.md) |
| Runtime environment | `environments.ros2` (domain id / loopback isolation / router) | [Runtime Environment Ros2Environment](./services/ros2_environment.md) |

Whether a skill is deployed comes from the robot configuration; read `is_available` before calling anything else, see [Skills & Extensions](../usage/configuration/skills.md). Service management conventions are in [Platform Services](../usage/configuration/services.md).

## Common proxy surface

Every capability proxy has the following members, so module pages only document what is capability-specific. Skill proxies are a subset: they have no `as_adapter`, but they do read and write their own config domains. Capability slots still have `as_adapter`.

**Identity and handle**

| Member | Description |
|--------|-------------|
| `slot_id` | Slot id, such as `"left_arm"` |
| `handle` | Slot handle `SlotHandle`, resolved lazily; accessing it while unbound raises |

**Health and lifecycle**

| Member | Description |
|--------|-------------|
| `health()` | Health snapshot `SlotHealth` (`is_usable` / `lifecycle` / `health` / `standing_faults` / `pbit_completed`) |
| `lifecycle()` | Lifecycle snapshot `CapabilityLifecycleSnapshot` |
| `faults()` | Current fault bag `Faults` (`revision` plus `records`) |
| `self_check(...)` | Run this slot's self-check on demand, returns `SelfCheckReport`; writes the fault latch, see [Self-check](../usage/diagnostics/self-check.md) |
| `ping(...)` | Runtime round-trip probe `PingReport` |

**Events**

| Member | Description |
|--------|-------------|
| `events.fault_changed` | Fault set changed; payload is `Faults` |
| `events.lifecycle_changed` | Lifecycle changed; payload is `CapabilityLifecycleSnapshot` |
| `events.subscribe(cb)` | Wildcard subscription to every event on this slot |

Some capabilities add their own events (such as `camera_session_changed` on `camera` or `lift_state_changed` on `lift`); see each module page.

**Config and adapters**

| Member | Description |
|--------|-------------|
| `has_adapter` | Whether an adapter is bound |
| `as_adapter(type)` | Typed view onto a concrete adapter, for adapter-private extensions |
| `get_config()` | Read this slot's config domains as a typed dataclass |
| `set_config(cfg)` | CAS commit; raises `ConfigurationConflict` |
| `edit_config()` | Context manager committing only changed domains on exit |

The rules are in [Configuration](../examples/configuration.md). Some proxies also expose identity and frame properties: arms have `side` / `base_frame` / `eef_frame` / `tcp_frame` / `ft_frame`; grippers and hands have `side`; the chassis has `base_frame` / `map_frame` / `odom_frame`; body, head and arms have `base_frame` (head also has `eef_frame`); cameras have `color_frame` / `depth_frame` / `imu_frame`; power has `id`.

## How to read a module page

Capability, skill, and platform-service reference pages now follow one skeleton:

1. **Header card**: capability id, slots, domain, version, resource lock, import path, and Command / Operation / Channel / status-bag counts.
2. **Core concepts and working model**: layers, units, preconditions, and boundary behavior, with one flowchart.
3. **Quick start**: a minimal example that calls real methods and checks the result.
4. **API quick index**: anchor links, kind badges, default timeouts, resource locks, and a one-line summary.
5. **Proxy properties** (optional): read-only identity or frame attributes. The section is omitted when there are none.
6. **Methods**: flat `###` headings when there are 10 or fewer; grouped sections with `####` method headings when there are more. The signature block is authoritative.
7. **Channels**.
8. **Events**: module-specific events, plus shared `fault_changed`, `lifecycle_changed`, and wildcard `subscribe`.
9. **Types and enums**: each module type is defined once; method sections link back instead of repeating field tables.
10. **Status, faults, and resources**, then **See also**. This part states whether a `status()` bag exists, names each resource and its policy (`queue` / `reject`), and lists typical faults.

Shared Proxy members are folded into a disclosure, not repeated under every method.

Field names are snake_case (`frame_id`, `group_id`). Generated types also accept the camelCase alias (`frameId`); the two are equivalent.

## Documented SDK baseline

This site documents **fabot-sdk 1.2.0-dev.19**. When a page and your installed wheel disagree, the installed package wins: check `fabot.__version__` and `robot.sdk_version`, then consult [Version Compatibility](../../robot-system/compatibility.md).

After adding or changing an interface, run `npm run check:api` to verify that every `robot.*` call name in the docs really exists on `Robot.mock()`.
