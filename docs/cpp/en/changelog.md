---
title: Changelog
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Changelog

User-visible C++ SDK changes, newest first. C++ shares one version line with Python, so the substance of each release is the same; this page lists only what is visible on the C++ side. For the complete SDK changelog, see the [Python changelog](../python/changelog.md).

## After 1.2.0-beta.2 (in development)

2026-12-31

### Added

- [Dual arms](./reference/arms.md) and [whole-body motion](./reference/motion.md) now accept independent `left_end_frame` and `right_end_frame` parameters.
- [Motion service](./reference/services/ocs2.md) adds the `tuning` scenario-tuning domain; [Scenarios](./reference/scenarios.md) adds `State::builtins` (such as `builtins.at("vr_teleop")`), `Spec::bind_to`, and `Session::session_config`, and changes `TemporaryField` bounds to `std::optional<double>` (`min` / `max` / `exclusive_min`); [VR Teleop](./reference/skills/vr_teleop.md) adds the session-scoped `preset` domain.
- [Dataset recording](./reference/skills/dataset_record.md) lists optional chest and waist color cameras under automatic alignment and reports `NotReady` (`sources_not_ready`) with the missing source after waiting one capture timeout window.

### Changes and compatibility

- **Breaking changes** · Upgrade the server first, then replace shared `end_frame` with `left_end_frame` and `right_end_frame` on `arms` and `motion`. C++ dual-arm pose queries switch to `fabot::arms::DualPoseQuery` (positional overloads `get_pose(frame_id)` or `get_pose(frame_id, left_end_frame, right_end_frame)`), pose motion request structs append `BySide` (such as `fabot::arms::PoseMoveBySide` and `fabot::motion::PoseMoveBySide`), and `servo_pose` takes both strings in left/right order when specifying end frames. `arms().get_pose()` now defaults to each side's active TCP; pass `"left_eef", "right_eef"` for flange readings. Missing feedback on either arm returns `NotReady`. See [differences & migration](./usage/testing/migration.md).

### Fixes

- Restored dual-arm `command_target` capture from controller position commands without backfilling feedback after dropouts (> 100 ms).

## 1.2.0-beta.2

2026-12-31

### Added

- [Robot system operations](../robot-system/operations.md) adds `fabot motion start [--with-deps]` and `fabot motion stop [--cascade]`.

### Fixes

- [Body](./reference/body.md) `move_joint` and `move_joint_path` on whole-body controllers restore the prior body mode in MOVEJ after arrival if switching from OCS2 via HOLD reset it.
- Motion capability checks now gate features by declared backend capabilities.

## 1.2.0-beta.1

2026-12-31

### Added

- [Temporary scenarios](./reference/scenarios.md#enter) acquire and release modules per session, with independent auto-reclaim bindings (`State::temporary_bindings`) for [onboard VR 3.14](./reference/skills/vr_teleop.md), [joystick teleop 1.3](./reference/skills/joystick_teleop.md), and [dataset recording 6.1](./reference/skills/dataset_record.md). Fresh installations associate a default scenario.
- [Frame alignment 2.1](./reference/skills/frame_align.md#framealignconfig) supports manual sources, anchors and required channels. Recording checks camera bindings and channel selection.
- [Motion](./reference/motion.md#move_joint_trajectory) adds named trajectories and base control. Other additions include controller targets, driver impedance state and physical gripper positions.

### Changes and compatibility

- [Joystick teleop 1.3](./reference/skills/joystick_teleop.md#start) keeps zero-argument `start()` alongside `start(*job.binding)` and the `fabot::joystick_teleop::StartOptions` request overload (replacing `fabot::types::Empty`).

### Fixes

- Homing checks controller joint order and rejects repeated or stale feedback as evidence of arrival.

## 1.2.0-alpha.5

2026-12-31

### Added

- `servo_joint` is available on [single arms](./reference/arm.md#servo_joint), [dual arms](./reference/arms.md#servo_joint), [head](./reference/head.md#servo_joint), [torso](./reference/body.md#servo_joint) and [whole body](./reference/motion.md#servo_joint).

### Fixes

- Completed commands release their resources before returning acknowledgment.

## 1.2.0-alpha.4

2026-12-31

### Added

- [Platform services](./reference/services/index.md) gain consistent lifecycle and configuration controls plus five handles including media and clock sync. The recording workspace combines monitoring, management and replay.
- [INEX monitoring](./reference/services/inex.md) exposes local settings and service status. [Unit status](./reference/manager.md#unit_status) can include runtime diagnostics.

### Changes and compatibility

- **Breaking changes** · Removed `camera_sync` and alignment views. [Recording 6.0](./reference/skills/dataset_record.md) replaces profiles with `sources_json`. VR uses `pico.chassis_source`. Module state drops `controllable`. See [migration](./usage/testing/migration.md).
- Neither Rokae arm supports `get_enable` or `set_enable`. Even with enable feedback available, the system rejects queries and both enable and disable requests before reading feedback or issuing a command.
- **Breaking C++ ABI change.** `Robot::UnitStatus::pid` changed from `std::uint64_t` to `std::int64_t` with a default of `-1` for a missing process. The struct adds `std::optional<fabot::component::ConfigJsonValue> inex`. Recompile clients after upgrading.

### Fixes

- Accepted case variations in Rokae impedance feedback and restored the Python SDK wheel in the full system package.
- Optimized motion commands and frame delivery. Center-of-mass calculation matches joint names within each frame and skips frames missing end joint positions.
- Restored the head in recording previews and replay. Zero positions for missing head joints affect only the display.

## 1.2.0-alpha.3

2026-12-30

### Added

- [Workload and module controls](./reference/manager.md#workload) manage dependencies, operations and staged changes. [Scenarios](./reference/scenarios.md) support nested switches, checkpoint restores and reapplication.
- [Single-arm](./reference/arm.md#move_linear) and [dual-arm](./reference/arms.md#move_linear) split controllers support `move_linear` and `move_circle_ik` in MOVEJ. The in-house chassis routes velocity by current mode.
- [Robot models](./reference/services/urdf.md) support on-demand lightweight previews.

### Changes and compatibility

- **Breaking change** — [Recording 3.0](./reference/skills/dataset_record.md) starts episodes directly by dataset ID. Sessions, annotations and task descriptions are removed. Upgrade clients, console and recording tools together.
- [Operations](../robot-system/operations.md) groups commands by function. The console starts with the management service.
- Mobile frame alignment views are off by default and can be enabled on demand.

## 1.2.0-alpha.2

2026-12-30

### Fixes

- Added missing English and Chinese messages for dual-arm controller link timeouts.

## 1.2.0-alpha.1

2026-12-29

### Added

- VR protocol 3.13 reports available actions.

### Changes and compatibility

- **Breaking change** — [Frame alignment](./reference/skills/frame_align.md) consolidates capture and subscriptions on the skill and removes the standalone session.

### Fixes

- Restored mobile VR recording. Voice sessions now fall back to the NLP answer when synthesized speech is missing.

## 1.2.0-dev.24

2026-12-29

### Changed

- **Breaking change** — [Joystick 2.0](./reference/skills/joystick_teleop.md) replaces session APIs with synchronous `start()`, `stop()` and `status()`. Upgrade the SDK, robot system and console together.
- **Breaking change** — [VR 3.11](./reference/skills/vr_teleop.md) removes `calibrate` and `acquire_control`. Select following via `execution_path` or call `request_follow` from preview. Session snapshots now report the mobile recording source.

- **Breaking change** — [Scenarios](./reference/scenarios.md) removes built-in templates and exposes eight methods. Request activity through `list` and metadata through `current`. Use `update` to save, `remove` to delete and the `start` option of `activate` in place of `manager.apply_and_start`. Look up receipts with Manager’s `result`.
- [Dataset recording](./reference/skills/dataset_record.md) adds SDK and VR mobile manipulation profiles. [Frame alignment](./reference/skills/frame_align.md) adds planar velocity samples.

### Added

- Read-only kinematics service: [`robot.kinematics()` / `robot.services().kinematics()`](./reference/services/kinematics.md) with `compute_fk`, `compute_ik`, `get_motion_limits`, `check_collision`, `validate_trajectory`, and L1 / L2 / L3 confidence levels.
- Model snapshots & change notifications: [`robot.services().urdf()`](./reference/services/urdf.md) v0.2.0 adds `query_manifest` and `model_changed`; `robot.urdf()` adds `info(UrdfOptions)`, role-based `prefetch()`, `joint_positions()`, and disk caching; `robot.events().model_changed(callback)` subscribes to updates; `UrdfInfo` adds `snapshot`, `model_id`, `source`, `execution_mode`, `consistency`, `config_digest`, and `complete`.
- Local matrix ↔ pose conversions: added `fabot::frames::matrix_to_pose` and `pose_to_matrix` in `<fabot/frames.hpp>` (also static helpers on `robot.frames()`), matching Python validation rules.
- Dataset recording: [`robot.skills().dataset_record()`](./reference/skills/dataset_record.md) adds `delete_vr_episode`, `discard_current`, `read_frames`, and `read_recording`; `SessionOptions` adds `sources_json`.
- Joint impedance: `get_impedance` / `set_impedance` on `arm` and `arms` now support iNex dual arms as well as Rokae.

### Changed

- VR teleop timing: preview, simulation, and supervised hardware all use local host arrival time; headset clock probing is removed.
- Motion launch config: `launch.vr_route` on [`robot.services().ocs2()`](./reference/services/ocs2.md) adds `Auto` as the new default.
- Chassis navigation preconditions: on the in-house chassis, `move_pose`, `move_pose_relative`, and `move_station` all require `AUTONOMOUS` (otherwise returning `PreconditionFailed`).

### Earlier 1.2.0-dev notes (through 1.2.0-dev.19)

### Added

- Robot info: `robot.info()` returns `RobotInfo` (`system_version`, capability slots, nameplate, bill of materials, wiring, and a model-resource summary).
- Model: `robot.urdf().load()` loads the current URDF on demand (`xml` / `read_asset` / `export_to`). Inventory and chunked reads are on [`robot.services().urdf()`](./reference/services/urdf.md).
- Frame service: [`robot.services().tf()`](./reference/services/tf.md) (query, edit edges, tools, calibration, dynamic stream). The client `robot.frames()` remains.
- Frame alignment: the [`robot.skills().frame_align()`](./reference/skills/frame_align.md) skill, and the client session `robot.align()`.
- Host service: [`robot.services().host()`](./reference/services/host.md) (diagnostics, staged motion settings and apply).
- Motion service: [`robot.services().ocs2()`](./reference/services/ocs2.md) starts the controller from its launch config. The default hardware is mock.
- Camera launch files: the separate service handle is no longer on the SDK. Use [`robot.services().host().orbbec_launch_files()`](./reference/services/orbbec_sdk_ros2.md).
- Strategies: `robot.strategies().recovery_strategy()` (e-stop recovery configuration).
- Events: `robot.events().reset_pressed()`, a long press of the robot reset button.
- Single arm: `get_impedance` / `set_impedance`. `DISABLED` returns to position control. `LOW` and `HIGH` are both joint-impedance drag; the current controller reports both as `HIGH` and does not change stiffness.
- Lift: height points `get_height_points` / `save_height_point` / `delete_height_point` / `move_height_point`. `HeightPoint` is `name` and `height` in metres. `move_height_point` has only the request overload.
- Frames: `set_default_tool` (an empty tool name means the flange) and `tree()`.
- Camera: `capture_compressed` (JPEG, `max_edge` / `jpeg_quality` / `reuse_ms`), and the `color_compressed` / `depth_compressed` / `registered_depth_compressed` channels.
- Connection: `Robot::connect` (together with an `SdkApplication`) and `Robot::from_backend` accept `mock_slots`, mixing a live robot with local mocks per slot. `robot.is_mock_slot(slot_id)` reports whether a slot is a local mock.
- Sessions: `robot.events().sdk_connected()` / `robot.events().sdk_disconnected()`; `robot.manager().sdk_sessions()` reads online clients (including `client_ip`).
- Configuration: `plan` / `settings` / `stage` / `apply` on `robot.configuration().motion()`, and `robot.configuration().camera().orbbec_launch_files()`.
- Observability: `robot.services().obs_collector().query_metrics()` and `query_metrics_page()`.
- Errors: `ErrorDiagnostics` adds `description` (why the call failed) and `advice` (what to check, following the active language).

### Changed

- Robot snapshot: `robot.state()` is now `robot.status()`, returning `RobotStatus` (the previous run state `mode` / `health`, plus the slot status bags).
- Version: `robot.version()` is removed. Read the system version from `robot.info().system_version`. The SDK version is `fabot::Robot::sdk_version()`.
- E-stop: `robot.estop().state()` is now `robot.estop().status()`.
- Log history: `robot.logs().history()` is now `robot.services().obs_collector().query_logs(...)`.
- Observability store: `robot.obs().store()` is now `robot.services().obs_collector().get_store()`.
- Service status: `state()` on a service handle is now `status()`.
- Chassis: the `get_stations` alias is removed; only `get_station` remains. Station ids are `std::string`.
- Joint reads: the `get_joints` alias is removed; only `get_joint` remains (arm, arms, body, head, motion, gripper, hand).
- Dual-arm arrival: the default pose-orientation tolerance of `set_arrival_thresholds` is now `0.635`. Joint and pose moves take per-side tolerances.
- Whole-body motion: `move_joint` / `move_pose` take per-chain tolerances. A chain that is not part of this move cannot have a per-side tolerance greater than 0.
- Voice semantics: `voice_aiui.get_state()` is now `get_status()`.
- Screen: the `get_state` alias is gone; only `get_status` remains.
- Camera and multi-camera sync: `capture` / `capture_synced` take `rpc_timeout`. When omitted, the call timeout is the request `timeout_ms` (8000 for capture, 5000 for sync).
- Frames: `persist=true` on `set_frame` / `set_tool` writes through the connected robot.
- Lift: Python no longer has `get_enable` / `set_enable`. The current C++ public header still has both. Position commands, `servo_height`, and homing still recover faults and enable the column.

### Compatibility

- The renames above are breaking. See [From the 1.1.0 docs to the current development line](./usage/testing/migration.md#from-the-110-docs-to-the-current-development-line).

2026-12-24 addendum

### Added

- Skills: [`robot.skills().joystick_teleop()`](./reference/skills/joystick_teleop.md), [`robot.skills().vr_teleop()`](./reference/skills/vr_teleop.md), [`robot.skills().dataset_record()`](./reference/skills/dataset_record.md).
- Service: [`robot.services().xrt()`](./reference/services/xrt.md).
- Scenario library: `robot.scenarios()` (`list` / `inventory` / `module_config` / `catalog` / `current` / `get_template` / `create_from_template` / `get` / `save` / `erase` / `preview` / `preview_system` / `preview_restore` / `apply` / `result`), see [The Robot Facade](./reference/robot.md#scenarios). The delete method is `erase`, matching Python `delete`.
- Motion: `get_control_owner` / `get_active_stack` / `get_wbc_capabilities` / `set_home_joint_reference`, see [Motion](./reference/motion.md).

### Removed

- Capability slot `teleop` (`robot.teleop()`). `RobotFaults` no longer has a `teleop` bag, and `mock_slots` no longer accepts `teleop`. Joystick and VR teleoperation now go through the skills above. The old page is [teleop](./reference/teleop.md).

### Changed

- Frame-align skill: `get_views` is now `list_views`, `capture_aligned` is now `capture`, `get_snapshot` is gone, and `read_streams` is new. See [Frame Alignment](./reference/skills/frame_align.md).
- Client session `robot.align()`: `capture_aligned` is now `capture`. See [The Robot Facade](./reference/robot.md#align).
- Skill proxies no longer expose `as_adapter`. Capability slots still do.
- Lift: `set_height_zero`, `get_enable` and `set_enable` are removed. See [Lift](./reference/lift.md).

### Compatibility

- Removing the `teleop` slot, the frame-align renames, and dropping the lift enable and zero methods are breaking. See [From the 1.1.0 docs to the current development line](./usage/testing/migration.md#from-the-110-docs-to-the-current-development-line).

## 1.2.0-dev.16

Development build

### Added

- The C++ SDK gains its own documentation track, path-symmetric with the Python track.
- The reference area is filled out with 16 capability module pages, diagnostic codes, a text-catalog explainer, and skills and platform-service pages.
- The examples area adds 21 capability-organised C++ examples.
- Overview, requirements, connection, commands and operations, status and faults, frames, configuration, mock and migration pages now have C++ versions.

### Changed

- Motion Operations take a single request object (`move_joint(JointMove)` and friends) rather than expanded positional arguments.
- Sync-layer failures throw `std::runtime_error`; the diagnostic code is available through the transport layer's `Result`.

### Compatibility

- This is a development build with no cross-version behaviour guarantees.
- Requires C++17 and CMake ≥ 3.24; archives ship separately for amd64 and arm64.

## Version compatibility

The C++ SDK, the Python SDK and the robot system share one product version number. Matched versions are the combination we test; validate thoroughly yourself when mixing. See [Version Compatibility](../robot-system/compatibility.md) for reading version numbers and checking both sides.
