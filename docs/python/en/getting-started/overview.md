---
title: Overview & Architecture
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Overview & Architecture

The fabot SDK is a client development kit for integrators, used to connect to, control and monitor a fabot robot from your application. It ships two language entry points: Python (`fabot-sdk` wheel, import name `fabot`) and C++ (`fabot-sdk-cpp` archive, library `libfabot_sdk.so`). Both share one version line and an aligned interface; the differences are catalogued in [Differences from Python](../usage/testing/migration.md). This page covers where the SDK sits, the core concepts and the API layers; installation and version compatibility are in [Installation & Configuration](../../getting-started/install/index.md).

## Where the SDK sits

The SDK runs inside your application process and talks to the robot control plane over Zenoh native plus FlatBuffers. It does not link ROS (`rclcpp` / `rclpy`), so it runs on any host that meets the dependencies (see [Requirements](./requirements.md)).

```mermaid
flowchart LR
    App["Application<br/>(SDK: Robot)"] <-->|"Zenoh + FlatBuffers<br/>control plane 7557"| Manager["Robot control plane"]
    Manager --> Cap["Capability<br/>(implementation)"]
    Manager --> Svc["Service<br/>(platform service)"]
    Manager --> Skill["Skill"]
    Manager -.->|"shared-memory frame tree"| App
```

A capability is a domain feature unit on the robot (chassis, arm, camera, …) installed into a slot; the SDK provides a strongly typed proxy per slot. A platform service is a resident process on the robot that the SDK can start, stop, configure and inspect, see [Platform Services](../usage/configuration/services.md). A skill combines several capabilities into a higher-level semantic unit reached through `robot.skills`, see [Skills & Extensions](../usage/configuration/skills.md).

The "robot control plane" above is provided by the software running on the robot host (the **robot system**), and it is normally **preinstalled with the robot** — integrators usually do not deploy it. Day-to-day application work only needs the SDK; for checking versions, starting or stopping services, or opening the browser page on site, use the `fabot` command and the `fabot open` local console on the robot host, see [Robot System Operations & Local Console](../../robot-system/operations.md). To install, upgrade or reconfigure the robot system yourself, see [Installing & Upgrading the Robot System](../../robot-system/install.md) and [Configuring the Robot System](../../robot-system/config.md).

## At a glance

```python
from fabot import Robot

with Robot.connect("127.0.0.1", 7557) as robot:
    robot.wait_ready()                                        # wait for bound, essential slots
    print(robot.status().mode.name, robot.status().health.name)  # run mode and health
    robot.chassis.servo_twist(vx=0.2, vy=0.0, vtheta=0.0)    # chassis velocity command
```

`Robot.connect(host, port, options=None)` connects and returns a `Robot`; for local use (SDK and the robot control plane on the same host) write `Robot.connect()` and the default configuration discovers the endpoint. `from_config` / `from_endpoint` / `from_backend` and the offline `Robot.mock()` are also available, see [Connection & Lifecycle](../usage/basics/connection.md).

## Capabilities, slots and proxies

The SDK ships typed proxies for 15 capability modules, reached through 23 slot properties on `Robot` (`robot.<slot>`). One capability can be installed in several slots (left and right arm), and each slot is an independent instance of the same API.

| Module | Slot properties | Description |
|--------|-----------------|-------------|
| Body `body` | `robot.body` | Body joints, waist pose and velocity servo → [body](../reference/body.md) |
| Arm `arm` | `robot.left_arm` / `robot.right_arm` | Single-arm joints, end-effector poses, wrench and compliance → [arm](../reference/arm.md) |
| Arms `arms` | `robot.arms` | Dual-arm coupling, impedance drag and synchronized motion → [arms](../reference/arms.md) |
| Hand `hand` | `robot.left_hand` / `robot.right_hand` | Finger opening, joints and tactile arrays → [hand](../reference/hand.md) |
| Gripper `gripper` | `robot.left_gripper` / `robot.right_gripper` | Opening, velocity / force limits and servo → [gripper](../reference/gripper.md) |
| Head `head` | `robot.head` | Head yaw / pitch, pose motion and constraint mode → [head](../reference/head.md) |
| Chassis `chassis` | `robot.chassis` | Velocity servo, map and station navigation, parking / locking → [chassis](../reference/chassis.md) |
| Motion `motion` | `robot.motion` | Whole-body regime, joint / pose goals, homing and presets → [motion](../reference/motion.md) |
| Power `power` | `robot.power_1` / `robot.power_2` | Energy, voltage, current, temperature, charging → [power](../reference/power.md) |
| IO `io` | `robot.io` | GPIO line acquire, release, level I/O and chip inventory → [io](../reference/io.md) |
| Camera `camera` | `robot.head_camera` / `robot.chest_camera` / `robot.waist_camera` / `robot.left_wrist_camera` / `robot.right_wrist_camera` | Capture, calibration, imaging control and 15 streams → [camera](../reference/camera.md) |
| Screen `screen` | `robot.screen` | Text, image and video display → [screen](../reference/screen.md) |
| Light `light` | `robot.light` | Strip mode, color, brightness and period → [light](../reference/light.md) |
| Voice `voice` | `robot.voice` | Microphone capture, speaker playback, volume and wake word → [voice](../reference/voice.md) |
| Lift `lift` | `robot.lift` | Height read/write, absolute and relative moves, homing and servo → [lift](../reference/lift.md) |

Joystick and VR teleoperation now go through the [`joystick_teleop`](../reference/skills/joystick_teleop.md) / [`vr_teleop`](../reference/skills/vr_teleop.md) skills. The old capability slot is described in [teleop](../reference/teleop.md).

Every proxy also has a common surface: `slot_id`, `handle`, `events`, `health()`, `lifecycle()`, `faults()`, `ping()`, `has_adapter`, `as_adapter(...)` and config access, see [Reference Overview](../index.md).

## Robot-wide entries

| Entry | Description |
|-------|-------------|
| `robot.estop` | Software e-stop: `engage()` / `release()` / `status()` / `is_asserted`; recovery in [Troubleshooting](../troubleshooting.md) |
| `robot.events` | Robot events: `estop_changed` / `robot_state_changed` / `registry_changed` / `config_changed` / `service_state_changed` / `faults_changed` / `reset_pressed` (long press of the reset button), plus wildcard `subscribe()` and `emit()`, see [Events & Data Channels](../usage/data/events-channels.md) |
| `robot.logs` | Structured logs: live subscription, custom emission and freezing. History is `robot.services.obs_collector.query_logs(...)`, see [Logs, Metrics & Observability](../usage/diagnostics/observability.md) |
| `robot.metrics` | Metrics: subscription, SDK counter snapshots, custom gauge / counter / histogram |
| `robot.frames` | Frame queries and transforms (`lookup` / `transform` / `transform_points`) with no ROS dependency, see [Frames & Transforms](../usage/data/frames.md) |
| `robot.workload` / `robot.modules` | [Workload and module controls](../reference/manager.md#workload) |
| `robot.urdf` | `load()` loads the current URDF on demand (`xml` / `read_asset` / `export_to`); inventory and chunked reads are in [Model Resources Urdf](../reference/services/urdf.md) |
| `robot.info()` | Robot info `RobotInfo`: `system_version`, capability slots, nameplate, bill of materials, wiring, model-resource summary |
| `robot.sdk_version` | SDK version installed on this machine (a property). The system version is `robot.info().system_version` |
| `robot.services` | Platform services: `ros2`, `obs_collector`, [host](../reference/services/host.md), [tf](../reference/services/tf.md), [urdf](../reference/services/urdf.md), [kinematics](../reference/services/kinematics.md), `ocs2`, [`xrt`](../reference/services/xrt.md), [`inex`](../reference/services/inex.md), [`media`](../reference/services/media.md), [`mediamtx`](../reference/services/mediamtx.md), [`rmw_zenohd`](../reference/services/rmw_zenohd.md), [`time_sync`](../reference/services/time_sync.md), [`vr_video`](../reference/services/vr_video.md). The observability store is `obs_collector.get_store()`; handle status is `status()`. See [Platform Services](../usage/configuration/services.md) |
| `robot.environments` | Runtime environment `environments.ros2` (domain / communication settings); config only, see [Platform Services](../usage/configuration/services.md) |
| `robot.skills` | five skills: [frame_align](../reference/skills/frame_align.md), `voice_aiui`, [`joystick_teleop`](../reference/skills/joystick_teleop.md), [`vr_teleop`](../reference/skills/vr_teleop.md), [`dataset_record`](../reference/skills/dataset_record.md), see [Skills & Extensions](../usage/configuration/skills.md) |
| `robot.scenarios` | Versioned scenario library and confirmed deployments, see [Scenarios](../reference/scenarios.md) |
| `robot.manager` | Supervisor snapshots, online sessions, unit and whole-deployment control, see [Manager](../reference/manager.md) |
| `robot.strategies` | Strategy `recovery_strategy` (e-stop recovery configuration) |
| `robot.configuration` | Whole-robot config read/write (`get()` / `apply()`), see [Robot Configuration (Configuration)](../reference/configuration.md) and [Configuration](../usage/configuration/configuration.md) |
| `robot.connection` | Connection state query and subscription (`is_connected()` / `subscribe()`), see [Connection & Lifecycle](../usage/basics/connection.md) |
| `robot.status()` | Robot snapshot `RobotStatus`: the previous run state `mode` / `health` / `root_causes` / `domains`, plus slot status bags, see [Status, Faults & Lifecycle](../usage/data/status-faults.md) |
| `robot.faults()` | Fault snapshot aggregated per slot `RobotFaults` |
| `robot.self_check()` | Trigger a whole-robot self-check on demand, summarised as `RobotSelfCheck`; slots expose the same method, see [Self-check](../usage/diagnostics/self-check.md) |
| `robot.ping()` / `robot.freeze()` | Runtime round-trip probe; freeze the observability flight recorder |
| `robot.wait_ready()` | Wait for bound, essential slots; `close()` / `with` releases the connection |

## Core terms

| Term | Meaning |
|------|---------|
| Capability | A callable domain feature unit (IO, chassis, arm, …) |
| Skill | A higher-level unit combining several capabilities (frame alignment, voice semantics, joystick / VR teleoperation, dataset recording) |
| Service | A resident robot process the SDK only manages at the lifecycle and config level |
| Command | One synchronous request/response call |
| Operation | A long-running, cancelable task (navigation, trajectories, voice capture) |
| Channel | A server-pushed data stream (camera images, joint positions) |
| Event | One message delivered by the subscription mechanism |
| Slot | A pluggable capability installation site (such as `left_arm`, `head_camera`) |
| Robot Facade | The application-facing entry `Robot` |
| QoS | Channel quality profile: `"latest"` / `"realtime"` / `"reliable"` (a string passed as `qos_profile`) |
| Status bag | A GET-only capability status snapshot that cannot be subscribed |
| Diagnostic code | A 32-bit error / fault identifier rendered by [Catalogs](../usage/diagnostics/catalogs.md) |

## Two API layers

| Layer | API | Description |
|-------|-----|-------------|
| Product (Python) | `fabot.Robot` and capability / skill proxies | Strongly typed per slot; **use this layer day to day** |
| Product (C++) | `fabot::Robot` and slot proxies | The C++ counterpart of the Python facade — see [C++ API Reference](../../cpp/reference/index.md) |
| Core | `fabot.core.SystemClient` / `SlotHandle` | Transport-level API with raw byte payloads, for advanced use and internals |

The C++ transport layer is `fabot::client::SystemClient` / `SlotHandle` returning `Future<Result<T>>`; the Python transport layer raises. Both SDKs share the same wire protocol and diagnostic codes.

## Sync and async

The default API is synchronous; `fabot.core.asyncio_client` offers an asyncio mirror (`SystemClient` / `SlotHandle` / `OperationHandle`).

:::warning Never call blocking APIs on the SDK I/O thread
Calling synchronous interfaces from an event callback (an SDK internal thread) raises `ClientThreadError`. Keep callbacks lightweight and move blocking work to your own thread.
:::

## Error model

Protocol failures raise subclasses of `FabotError` carrying `code` (a diagnostic code), `retryable`, `trace_id` and a local `message`; `category` is only a construction tag and is not transmitted. Subclasses cover `Timeout` / `NotFound` / `InvalidArgument` / `ResourceConflict` and friends, plus configuration, adapter and frame errors (`ConfigurationConflict` / `AdapterMismatch` / `AdapterUnbound` / the `FrameError` family). See [Error Handling](../usage/diagnostics/errors.md). Human-facing error / log / fault / metric text comes from `Catalogs`, see [Catalogs](../usage/diagnostics/catalogs.md) and the [Catalogs reference](../reference/catalogs.md).

## Next steps

- [Installation & Configuration](../../getting-started/install/index.md): requirements, installing the Python and C++ SDKs, robot-system install and configuration, version compatibility
- [Tutorial](./quickstart.md): run your first Python program
- [Your First C++ Program](../../cpp/getting-started/quickstart.md): create a CMake project and connect to a robot
- [Usage](../usage/index.md): connection, commands and operations, events and channels, status and faults, logs and metrics, frames, configuration, errors, catalogs, mock
- [Robot System Operations & Local Console](../../robot-system/operations.md): the `fabot` command, the `fabot open` UI, service start and stop
- [Python API Reference](../index.md): Robot entry, catalogs, shared types, the 15 capability modules, plus skills and platform services
- [C++ API Reference](../../cpp/reference/index.md): the `fabot::Robot` facade, core types, capability pages grouped by domain, mock and the two-SDK differences
