---
title: Differences from Python
status: draft
description: A field-by-field comparison of the fabot C++ and Python SDKs — calling forms, errors and diagnostic codes, frames gaps, mock channels, naming aliases, distribution and install channels, with a Python-to-C++ mapping table.
owner: fabot-core
updated: 2026-12-31
---

# Differences from Python

The two SDKs share one version line and largely the same type and method names, so the Python pages read as valid reference material. But a handful of differences are **deliberate**, and you must know them when porting from Python.

## After 1.2.0-beta.2

- **Per-side end frames on dual-arm & whole-body calls (breaking)**: Upgrade the server first, then replace shared `end_frame` with `left_end_frame` and `right_end_frame` on `arms` and `motion`. C++ dual-arm pose queries switch to `fabot::arms::DualPoseQuery` (positional overloads `get_pose(frame_id)` or `get_pose(frame_id, left_end_frame, right_end_frame)`), dual-arm and whole-body pose motion request structs append `BySide` (such as `fabot::arms::PoseMoveBySide` and `fabot::motion::PoseMoveBySide`), and `servo_pose` takes both strings in left/right order when specifying end frames. `arms().get_pose()` now defaults to each side's active TCP; pass `"left_eef", "right_eef"` for flange readings. Missing feedback on either side returns `NotReady`.
- **Joystick skill 1.3 (1.2.0-beta.1)**: Zero-argument `start()` remains valid alongside `start(*job.binding)` and the `fabot::joystick_teleop::StartOptions` request overload (replacing `fabot::types::Empty`).

## Since 1.2.0-alpha.4

- Remove `fabot_camera_sync` from deployments and scenarios. Keep cameras streaming and switch to [FrameAlign](../../reference/skills/frame_align.md) `capture` or `bundles`. Remove old views and recording profiles. Use `list_sources()` and `sources_json`.
- Upgrade SDK, console and robot system together. Module state drops `controllable`. Preview membership changes before applying an old scenario and add services you want to keep.

## At a glance

| Aspect | Python | C++ |
|--------|--------|-----|
| Slot access | Attribute `robot.left_arm` | Method `robot.left_arm()` |
| Connect | `Robot.connect(...)` returns `Robot` | Returns `Future<Robot>`; call `.get()` for a `Result` |
| Failure | Raises a `FabotError` subclass carrying `code` | Sync layer throws `fabot::client::SdkError` (`std::runtime_error` subclass with `code` and diagnostics); transport layer returns `Result` |
| Motion calls | Expanded into keyword arguments | Request object only |
| State enums | `IntEnum` with `.name` | `enum class`; convert to a name yourself |
| Frames | `FrameSystem` + `matrix_to_pose` / `pose_to_matrix` | Same method names (`tree` / `list_frames` / `wait_for_transform` / `set_default_tool` / `<fabot/frames.hpp>`); returns `fabot::tf::Result` |
| Mock channels | Frame-push entry available | Inject through `MockBackend` |
| Install | `pip install` / `fabot sdk` | Unpack a zip, run `fabot_sdk_install.sh` |
| Distribution | Wheel shipped with the robot system | Standalone zip, not in the robot system |

## Calling forms

### Slots are methods

This example requires a driver that supports enable control. Both Rokae arms reject `get_enable` and `set_enable`. Do not run this enable sequence on those models.

```python
robot.left_arm.set_enable(True)
```

```cpp
robot.left_arm().set_enable(true);
```

A C++ slot accessor resolves the slot as soon as it is used. To test whether a capability exists, ask `has_adapter("left_arm")` rather than catching an exception.

### Motion calls take a request object

Python expands known request tables into keyword arguments. C++ deliberately takes a single request object for motion calls, to avoid mis-ordering consecutive `double`s.

Python:

```python
op = robot.left_arm.move_joint(
    JointPositions(positions=target),
    mode=TimingMode.DURATION,
    duration=2.0,
)
```

C++:

```cpp
fabot::arm::JointMove request;
request.target.positions = target;
request.mode = fabot::types::TimingMode::DURATION;
request.duration = 2.0;
auto op = robot.left_arm().move_joint(request);
```

Fields accept both the original camelCase name and the snake_case alias.

This applies only to motion operations generated with `cpp_flatten: false` (`move_*` on `arm` / `arms` / `body` / `head` / `motion` / `chassis` / `gripper` / `hand` / `lift`). Other commands still take ordinary arguments, e.g. `show_text("...")` and `set_volume(0.6)`.

### Connect returns a future

```python
with Robot.connect("127.0.0.1", 7557) as robot:
    robot.wait_ready()
```

```cpp
auto result = fabot::Robot::connect("127.0.0.1", 7557).get();
if (!result) {
    return 1;
}
auto robot = std::move(result.value());
robot.wait_ready();
robot.close();          // no RAII guard; close explicitly
```

C++ `Robot` has no `with` equivalent: call `close()` yourself.

## Errors and diagnostic codes

Python raises `FabotError` subclasses carrying `code`, `category` and `trace_id` on the exception.

C++ splits into two layers:

- The product layer (`Robot` and the slot proxies) is synchronous and throws `fabot::client::SdkError` (a `std::runtime_error` subclass) preserving `code`, `category`, and `diagnostics.description` / `advice`, paired with `fabot::Catalogs` and `fabot::format_diagnostic`.
- The transport layer (`SystemClient` / `SlotHandle`) returns `Future<Result<T>>`, where `Result::error()` keeps `code` and `category` intact.

Code semantics and text are shared across both SDKs — see [Diagnostic Codes](../../reference/error-codes.md) and [Catalogs](../../reference/catalogs.md).

## Enums have no names

Python's `IntEnum` exposes `.name`; C++'s `enum class` is just an integer with no built-in string conversion. Write a `switch` when you need to print:

```cpp
const char* mode_name(fabot::client::RobotMode mode);
```

See the enum value tables in [Core Types and Enums](../../reference/types.md).

## Frames comparison

C++ frames now provide `tree()`, `list_frames()`, `wait_for_transform(...)`, `set_default_tool(...)`, `scoped_frame(...)`, and `<fabot/frames.hpp>` `matrix_to_pose` / `pose_to_matrix`. Differences are only in return and parameter types:

| Aspect | Python | C++ |
|--------|--------|-----|
| Return type | Returns `Transform3d` or raises | `fabot::tf::Result<T>` (check status before `.value`) |
| Write edge input | `(parent, child, transform)` | `fabot::tf::EdgeRecord` |
| Matrix ↔ pose | `fabot.frames.matrix_to_pose` / `pose_to_matrix` | `fabot::frames::matrix_to_pose` / `pose_to_matrix` (also on `robot.frames()`) |

Details in [Frames](../../reference/frames.md).

## Mock

| Capability | Python | C++ |
|------------|--------|-----|
| Basic mock | `Robot.mock()` | `Robot::mock()` |
| Inject command returns | Attach a handler to the proxy | `MockRobot`'s `on_<method>` |
| Push channel frames | Push entry available | `MockBackend::set_subscribe_handler` + `push_frame` |
| Push events | Push entry available | `MockBackend::push_event` |
| System version (`info().system_version`) | `MockBackend.product_version` (default `"0.0.0"`) | `MockBackend::set_version` |

C++ channels are not stubbed by default, and opening one fails — the easiest gotcha here. See [Mock](./mock.md).

## Naming aliases

The public headers no longer emit these old names. Only the real method remains:

| Removed name | Method that remains | Where |
|--------------|---------------------|-------|
| `get_joints` | `get_joint` | arm / arms / body / gripper / hand / head / motion |
| `get_intrinsics` | `get_calibration` | camera |
| `get_state` | `get_status` | light / screen / voice |
| `get_stations` | `get_station` | chassis |

`get_stations` has been removed from the chassis proxy. This documentation uses only the remaining method names.

## From the 1.1.0 docs to the current development line

These renames are the same on Python and C++; only the call syntax is member functions. Additions such as `info`, `urdf`, `frame_align`, `host` and `tf` are in the [changelog](../../changelog.md).

| 1.1.0 docs | Current development line |
|------------|--------------------------|
| `robot.state()` | `robot.status()`, returning `RobotStatus` (the previous `mode` / `health`, plus slot status bags) |
| `robot.version()` | Removed. System version is `robot.info().system_version`; the SDK version is `fabot::Robot::sdk_version()` |
| `robot.estop().state()` | `robot.estop().status()` |
| `robot.logs().history(...)` | `robot.services().obs_collector().query_logs(...)` |
| `robot.obs().store()` | `robot.services().obs_collector().get_store()` |
| `.state()` on a service handle | `.status()` |
| `get_stations()` | Removed; only `get_station()` remains. Station ids are `std::string` |
| `get_joints()` | Removed; only `get_joint()` remains |
| `voice_aiui.get_state()` | `get_status()` |
| Screen `get_state()` | Removed; only `get_status()` remains |
| Lift `get_enable()` / `set_enable()` | Removed |
| `robot.teleop()` | Removed. Use [`robot.skills().joystick_teleop()`](../../reference/skills/joystick_teleop.md) / [`robot.skills().vr_teleop()`](../../reference/skills/vr_teleop.md). See [teleop](../../reference/teleop.md) |
| `frame_align` `get_views()` | `list_sources()` |
| `robot.align()` / `get_snapshot` | `robot.skills().frame_align().capture("", false)` |
| Lift `set_height_zero()` | Removed |

## Skill projection

Frame alignment returns `AlignedBundle` in both SDKs.

## Install and distribution

| Aspect | Python | C++ |
|--------|--------|-----|
| Package | Wheel `fabot-sdk` | Zip `fabot-sdk-cpp_<version>_<arch>.zip` |
| Installed into | Your Python environment | An install prefix (`/usr/local` by default) |
| Integration | `import fabot` | `find_package(fabot_sdk)` + `fabot_sdk::fabot_sdk` |
| Shipped with the robot system | Yes (`fabot sdk` manages it) | **No** |
| Uninstall | `pip uninstall fabot-sdk` | `fabot_sdk_uninstall.sh` (by install manifest) |

The C++ archive never enters a `.fpkg`, and there is no `fabot sdk` subcommand for it. See [Installing the C++ SDK](../../getting-started/install.md).

## Smaller notes

- **`get_config` takes no timeout**: C++ proxy `get_config()` / `set_config()` accept none and use `resolve_timeout` internally.
- **`apply_config` defaults to 10 s**: `configuration().apply_config()` uses `config_apply_timeout`, longer than an ordinary command.
- **`read_only` has no effect**: `CallOptions::read_only` currently does nothing server-side.
- **`preferred_labels` has no effect**: the server ignores `preferred_labels` in `ResolveConstraints` today.

## See also

- [C++ API Reference Overview](../../index.md)
- [Core Types](../basics/commands-operations.md): the C++ Result / Operation / Channel model
- [Frames](../../reference/frames.md): the three gaps and their workarounds
- [Mock](./mock.md): channel injection
