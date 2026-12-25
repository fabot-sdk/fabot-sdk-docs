---
title: Changelog
status: draft
owner: fabot-core
updated: 2026-12-25
---

# Changelog

User-visible changes listed in reverse version order. Each release pairs with the robot system of the same version number; the most recent general release is `1.1.0` (frozen on the `v1.1.0` branch), while `main` tracks the `1.2.0` development line. The product is still moving quickly, so we do not currently commit to compatibility across versions — for how to read a version number and the upgrade steps, see [Version Compatibility](../robot-system/compatibility.md).

The version dropdown in the top bar switches the documentation for each version; the changelog of a historical version only lists entries up to that version.

## 1.2.0-dev

2026-12-16 · Current development line (site version 1.2.0-dev.19, not yet frozen)

2026-12-17 addendum

### Added

- Robot info: `robot.info()` returns `RobotInfo` (`system_version`, capability slots, nameplate, bill of materials, wiring, and a model-resource summary).
- Model: `robot.urdf.load()` loads the current URDF on demand (`xml` / `read_asset` / `export_to`). Inventory and chunked reads are on [`robot.services.urdf`](./reference/services/urdf.md).
- Frame service: [`robot.services.tf`](./reference/services/tf.md) (query, edit edges, tools, calibration, dynamic stream). The client `robot.frames` remains.
- Frame alignment: the [`robot.skills.frame_align`](./reference/skills/frame_align.md) skill, and the client session `robot.align`.
- Host service: [`robot.services.host`](./reference/services/host.md) (diagnostics, staged motion settings and apply).
- Motion service: [`robot.services.ocs2`](./reference/services/ocs2.md) starts the controller from its launch config. The default hardware is mock.
- Camera launch files: the `orbbec_sdk_ros2` service handle is no longer on the SDK. Use [`robot.services.host.orbbec_launch_files`](./reference/services/orbbec_sdk_ros2.md).
- Strategies: `recovery_strategy` under `robot.strategies` (e-stop recovery configuration).
- Events: `robot.events.reset_pressed()`, a long press of the robot reset button.
- Single arm: `get_impedance` / `set_impedance`. `DISABLED` returns to position control. `LOW` and `HIGH` are both joint-impedance drag; the current controller reports both as `HIGH` and does not change stiffness.
- Lift: height points `get_height_points` / `save_height_point` / `delete_height_point` / `move_height_point`. `HeightPoint` is `name` and `height` in metres.
- Frames: `set_default_tool` (an empty tool name means the flange) and `tree()`.
- Camera: `capture_compressed` (JPEG, `max_edge` / `jpeg_quality` / `reuse_ms`), and the `color_compressed` / `depth_compressed` / `registered_depth_compressed` channels.
- Connection: `connect` / `from_config` / `from_endpoint` / `from_backend` accept `mock_slots`, mixing a live robot with local mocks per slot. `is_mock_slot(slot_id)` reports whether a slot is a local mock.
- Sessions: `events.sdk_connected` / `sdk_disconnected`; `manager.sdk_sessions()` reads online clients (including `client_ip`).
- Configuration: `plan` / `settings` / `stage` / `apply` on `configuration.motion`, and `configuration.camera.orbbec_launch_files`.
- Observability: `obs_collector.query_metrics` and `query_metrics_page`.
- Errors: `ErrorDiagnostics` adds `description` (why the call failed) and `advice` (what to check, following the active language). `localized()` and `with_context()` are available.

### Changed

- Robot snapshot: the old `state()` call is now `robot.status()`, returning `RobotStatus` (the previous run state `mode` / `health`, plus the slot status bags).
- Version: the old `version()` call is removed. Read the system version from `robot.info().system_version`. The SDK version is the `robot.sdk_version` property.
- E-stop: `robot.estop.state()` is now `robot.estop.status()`.
- Log history: `robot.logs.history()` is now `robot.services.obs_collector.query_logs(...)`.
- Observability store: `robot.obs.store()` is now `robot.services.obs_collector.get_store()`.
- Service status: `state()` on a service handle is now `status()`.
- Chassis: the `get_stations` alias is removed; only `get_station` remains. Station ids are strings.
- Joint reads: the `get_joints` alias is removed; only `get_joint` remains (arm, arms, body, head, motion, gripper, hand).
- Dual-arm arrival: the default pose-orientation tolerance of `set_arrival_thresholds` is now `0.635`. Joint and pose moves take per-side tolerances.
- Whole-body motion: `move_joint` / `move_pose` take per-chain tolerances. A chain that is not part of this move cannot have a per-side tolerance greater than 0.
- Voice semantics: `voice_aiui.get_state()` is now `get_status()`.
- Screen: the `get_state` alias is gone; only `get_status` remains.
- Camera and multi-camera sync: `capture` / `capture_synced` take `rpc_timeout_ms`. When omitted, the call timeout is the request `timeout_ms` (8000 for capture, 5000 for sync).
- Frames: `persist=True` on `set_frame` / `set_tool` writes through the connected robot.
- Lift: `get_enable` / `set_enable` are removed. Position commands, `servo_height`, and homing still recover faults and enable the column.

### Compatibility

- The renames above are breaking. See [From the 1.1.0 docs to the current development line](./usage/testing/migration.md#from-the-110-docs-to-the-current-development-line).

2026-12-24 addendum

### Added

- Skills: [`robot.skills.joystick_teleop`](./reference/skills/joystick_teleop.md), [`robot.skills.vr_teleop`](./reference/skills/vr_teleop.md), [`robot.skills.dataset_record`](./reference/skills/dataset_record.md).
- Service: [`robot.services.xrt`](./reference/services/xrt.md).
- Scenario library: `robot.scenarios` (`list` / `inventory` / `module_config` / `catalog` / `current` / `get_template` / `create_from_template` / `get` / `save` / `delete` / `preview` / `preview_system` / `preview_restore` / `apply` / `result`), see [Robot Entry](./reference/robot.md#scenarios). A mock connection fails.
- Motion: `get_control_owner` / `get_active_stack` / `get_wbc_capabilities` / `set_home_joint_reference`, see [Motion](./reference/motion.md).

### Removed

- Capability slot `teleop` (`robot.teleop`). `RobotFaults` no longer has a `teleop` bag, and `mock_slots` no longer accepts `teleop`. Joystick and VR teleoperation now go through the skills above. The old page is [Teleop](./reference/teleop.md).

### Changed

- Frame-align skill: `get_views` is now `list_views`, `capture_aligned` is now `capture`, `get_snapshot` is gone, and `read_streams` is new. See [Frame Alignment](./reference/skills/frame_align.md).
- Client session `robot.align`: `capture_aligned` is now `capture`. See [Robot Entry](./reference/robot.md#align).
- Skill proxies no longer expose `as_adapter`. Capability slots still do.
- Lift: `set_height_zero` is removed. See [Lift](./reference/lift.md).

### Compatibility

- Removing the `teleop` slot, the frame-align renames, and dropping lift `set_height_zero` are breaking. See [From the 1.1.0 docs to the current development line](./usage/testing/migration.md#from-the-110-docs-to-the-current-development-line).

## 1.1.0

2026-11-20 · General release

### Added

- Motion: the `move_*` calls accept a duration / velocity timing mode via `mode` (`TimingMode.DEFAULT` / `DURATION` / `VELOCITY`) plus `velocity` / `acceleration` / `jerk`. `DEFAULT` keeps the slot defaults; `DURATION` sets the total time explicitly; `VELOCITY` solves a time-optimal duration from the constraints (the solved value is a lower bound). Covers `arm` / `arms` / `body` / `head` / `motion` / `gripper` / `hand` / `lift`.
- Install: the robot system package bundles the matching SDK wheel, with a new `fabot sdk` command (`show` / `export` / `install` / `upgrade` / `init`), see [Installing the Python SDK](./getting-started/install.md).
- Logs: `robot.logs.history()` for persisted history (`limit` / `slot` / `unit` filters), `robot.logs.emit()` / `debug` / `info` / `warn` / `error` for custom records, and `robot.logs.freeze()` to freeze the flight recorder — see [Logs, Metrics & Observability](./usage/diagnostics/observability.md).
- Metrics: the new `robot.metrics` entry — `subscribe()`, `snapshot()` for the SDK's own counters, `records()` to project them into `MetricRecord`s, and `gauge` / `counter` / `histogram` for custom metrics.
- Frames: `robot.frames` (a `FrameSystem`) with `lookup` / `transform` / `transform_points` / `lookup_full` / `scoped_frame`, plus `Transform3d` algebra and pixel geometry helpers, with no ROS dependency — see [Frames & Transforms](./usage/data/frames.md).
- Events: `robot.events.emit()` publishes custom events; `robot.events.subscribe()` accepts `name` / `slot` filters.
- Skills: new `robot.skills.camera_sync` (multi-camera time pairing) and `robot.skills.voice_aiui` (transcripts, intents and synthesized speech) — see [Skills & Extensions](./usage/configuration/skills.md).
- Telemetry: `robot.ping()` probes runtime round-trip latency, and every slot proxy exposes the same method.
- Lift: new `lift` capability (`robot.lift`) — height read/write, absolute and relative moves, homing, servo and a height stream, see [Lift](./reference/lift.md).
- Observability store: new `robot.obs.store()` to inspect the collector's quota, per-directory usage and freeze files, see [Logs, Metrics & Observability](./usage/diagnostics/observability.md).
- Runtime environment: new `robot.environments.ros2` (domain id / communication settings, config only), see [Platform Services](./usage/configuration/services.md).
- Platform services: new `robot.services.ros2` (ROS 2 graph access) and `robot.services.obs_collector` (observability collection), see [Platform Services](./usage/configuration/services.md).
- Chassis: new `stop()` (platform-side braking) and `get_odometer()` (accumulated travel).
- Voice: new `configure_wakeword()` to set the wake phrase and threshold.
- Camera: new `perf_frame_shm()` to time the shared-memory frame path with a synthetic frame.
- Docs: new [Diagnostic Codes](./reference/error-codes.md), [Concurrency, Threading and Safety](./usage/basics/concurrency-and-safety.md), [Time Bases and Coordinate Conventions](./usage/basics/conventions.md) and [Migrating from 1.0.x to 1.1.0](./usage/testing/migration.md).

### Changed

- Wait parameters were renamed uniformly: the `duration` request field of `gripper` / `hand` / `chassis` and the arrival-threshold `max_timeout_s` are now `wait_timeout`; `lift` and `head.move_pose` have no controller duration, so their former `duration` and `wait_timeout` merged into a single total wait budget.
- State model: `RobotState` splits into two independent axes, `mode` (`RobotMode`) and `health` (`HealthState`), adds `root_causes` (`DiagnosticReason`) and `domains` (`DomainHealth`), and provides `is_normal` / `is_fatal` and friends. The old `.state` / `.reasons` fields no longer apply.
- Faults: every fault bag is now `Faults(revision, records: list[FaultState])`, where a `FaultState` is `code` (diagnostic code) / `source` / `state` / `severity` / `timestamp_us`, replacing the per-name fields.
- Errors: `FabotError` is identified by a 32-bit diagnostic code; `category` is only a local construction tag used to pick a subclass and is not transmitted. `retryable` is derived from the subclass (`Timeout` / `ResourceConflict` / `TransportError` / `Unavailable`).
- Catalogs: lookups are keyed by diagnostic code `0xXXXXXXXX`, `format_metric` is new, and `format_fault` no longer takes `capability_id`.
- Camera: `capture()` returns a full `FrameSet` (color / depth / registered depth / infrared / confidence); `get_calibration()` (intrinsics, extrinsics, baseline, depth scale), `get_imaging()` / `set_imaging()` are new; channels grow from 5 to 12. Cameras now start streaming automatically once active.
- Chassis: `servo_twist` / `move_pose` / `move_pose_relative` / `move_station` replace `move` / `move_relative` / `navigate_to_station` / `pause` / `resume` (`stop` is kept); `get_station()` replaces `list_stations()`; `set_pose` (relocalization), `get_twist`, `get_stage`, `get_odometer`, parking / lock / pause accessors and velocity / acceleration limits are new.
- Arm / arms / body / head: motion is unified as `move_joint` / `move_joint_path` / `move_pose` / `move_pose_relative` / `move_pose_path` / `move_pose_arc_by_points` / `move_pose_arc_by_center`, with `servo_pose` / `servo_twist` for short-cycle servoing, plus arrival thresholds and velocity / acceleration limits.
- Motion: `get_mode` / `set_mode` (`MotionMode`) replace the FSM interface; `get_wbc_state`, `get_center_of_mass`, `move_home`, `move_preset` and whole-body joint / pose goals are new.
- Gripper / hand: opening is normalized to [0, 1]; velocity and force limits are persistent settings; the hand gains five-finger tactile arrays and a `tactile()` channel.
- Voice: the hardware capability focuses on capture and playback (`listen` / `play_audio` / `begin_playback` / `write_audio` plus three channels), while semantic features moved to the `voice_aiui` skill.
- Light: `set_mode` gains `target_light`, and `LightStatus` fields become `period_ms` / `led_count`.
- Configuration: capability and skill config domains use `get_config()` / `set_config()` / `edit_config()` while robot bindings use `robot.configuration`; `edit_config()` submits only changed domains.

### Compatibility

- **Breaking changes**: the state model, fault shape, parameter names and most motion method names differ from 1.0.x — see [Migrating from 1.0.x to 1.1.0](./usage/testing/migration.md).

  - Explicitly setting a motion duration now requires `mode=TimingMode.DURATION` — a bare `duration=2.0` no longer takes effect.
  - The old `duration` parameter of the gripper / hand / lift / chassis is renamed to `wait_timeout`.
  - `positions` becomes `get_joint().positions`; read `.mode` / `.health` instead of `.state` / `.reasons`.

- The wire protocol is still `fabot/v1`, and the SDK and the robot system ship under one product version number.

## 1.0.2

2026-10-23 · Milestone release

### Added

- Camera: new `get_intrinsics()`, returning the color and depth intrinsics (K and distortion, no extrinsics) — see [Camera](./reference/camera.md).
- Slots: new `robot.waist_camera`; camera slots go from 4 to 5 and total robot slots from 22 to 23 — see [Robot Entry](./reference/robot.md#slots).
- Services: new `robot.services.orbbec_sdk_ros2` (Orbbec ROS camera backend, not started by default) — see [Platform Services](./usage/configuration/services.md).

### Compatibility

- No breaking changes: the `fabot/v1` interfaces stay compatible, so application code written for 1.0.0 / 1.0.1 keeps working.

## 1.0.1

2026-09-21 · Runtime fix only

- No changes to the public SDK interfaces; the robot side isolates its runtime libraries so they no longer conflict with other versions of the communication library on the system.
- Upgrading the SDK to 1.0.1 is still recommended so both ends share the same version — see [Version Compatibility](../robot-system/compatibility.md).

## 1.0.0

2026-09-17 · First stable release

- First published `fabot-sdk` (import name `fabot`): 16 capability modules, 22 slots, `fabot/v1` interfaces, Python ≥ 3.12 required.
- Runtime dependencies are pinned to exact versions; see the dependency table in [Installing the Python SDK](./getting-started/install.md).
- Starting from scratch? Read [Your First Program (Python)](./getting-started/quickstart.md) first.
