---
title: Changelog
status: draft
owner: fabot-core
updated: 2026-12-25
---

# Changelog

User-visible C++ SDK changes, newest first. C++ shares one version line with Python, so the substance of each release is the same; this page lists only what is visible on the C++ side. For the complete SDK changelog, see the [Python changelog](../python/changelog.md).

## 1.2.0-dev

2026-12-16 · Current development line (site version 1.2.0-dev.19, not yet frozen)

2026-12-17 addendum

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
