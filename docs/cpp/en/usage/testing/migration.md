---
title: Differences from Python
status: draft
description: A field-by-field comparison of the fabot C++ and Python SDKs — calling forms, errors and diagnostic codes, frames gaps, mock channels, naming aliases, distribution and install channels, with a Python-to-C++ mapping table.
owner: fabot-core
updated: 2026-12-24
---

# Differences from Python

The two SDKs share one version line and largely the same type and method names, so the Python pages read as valid reference material. But a handful of differences are **deliberate**, and you must know them when porting from Python.

## At a glance

| Aspect | Python | C++ |
|--------|--------|-----|
| Slot access | Attribute `robot.left_arm` | Method `robot.left_arm()` |
| Connect | `Robot.connect(...)` returns `Robot` | Returns `Future<Robot>`; call `.get()` for a `Result` |
| Failure | Raises a `FabotError` subclass carrying `code` | Sync layer throws `std::runtime_error` (**code lost**); transport layer returns `Result` |
| Motion calls | Expanded into keyword arguments | Request object only |
| State enums | `IntEnum` with `.name` | `enum class`; convert to a name yourself |
| Frames | `wait_for_transform` / `list_frames` / `tree` | Not available; use `merged()` and polling |
| Mock channels | Frame-push entry available | Inject through `MockBackend` |
| Install | `pip install` / `fabot sdk` | Unpack a zip, run `fabot_sdk_install.sh` |
| Distribution | Wheel shipped with the robot system | Standalone zip, not in the robot system |

## Calling forms

### Slots are methods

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

- The product layer (`Robot` and the slot proxies) is synchronous and throws `std::runtime_error{message}` on failure. **The diagnostic code is lost here.**
- The transport layer (`SystemClient` / `SlotHandle`) returns `Future<Result<T>>`, where `Result::error()` keeps `code` and `category` intact.

To get the diagnostic code from C++, go through the transport layer:

```cpp
auto resolved = robot._client().resolve("arm").get();
if (!resolved) {
    const auto code = resolved.error().code;       // the full diagnostic code
}
```

Code semantics and text are shared across both SDKs — see [Diagnostic Codes](../../../python/reference/error-codes.md).

## Enums have no names

Python's `IntEnum` exposes `.name`; C++'s `enum class` is just an integer with no built-in string conversion. Write a `switch` when you need to print:

```cpp
const char* mode_name(fabot::client::RobotMode mode);
```

See the enum value tables in [Core Types and Enums](../../reference/types.md).

## Three frames gaps

| Capability | Python | C++ alternative |
|------------|--------|-----------------|
| Whole tree | `frames.tree()` | `robot.frames().merged()` |
| Frame names | `frames.list_frames()` | `robot.frames().merged().frames()` |
| Wait for a transform | `frames.wait_for_transform(...)` | Poll `can_transform` / `lookup` |
| Default tool switch | `set_default_tool(side, tool, persist)` | No equivalent; write an edge with `set_frame` |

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

These renames are the same on Python and C++; only the call syntax is member functions. Additions such as `info`, `urdf`, `align`, `frame_align`, `host` and `tf` are in the [changelog](../../changelog.md).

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
| `frame_align` `get_views()` | `list_views()` |
| `frame_align` `capture_aligned()` | `capture()` |
| `frame_align` `get_snapshot()` | Removed. Preview with `robot.align().snapshot()` |
| `robot.align().capture_aligned()` | `robot.align().capture()` |
| Lift `set_height_zero()` | Removed |

## Skill projection

The Python product layer hydrates a skill's `client_projection` into friendly shapes; C++ returns the wire types directly (for example `SyncedFrameSetWire`). Only the shape of `robot.skills()` return values is affected, not capability slots.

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
