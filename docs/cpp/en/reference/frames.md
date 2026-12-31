---
title: Frames
status: draft
description: The C++ SDK FrameSystem — lookup, wait, list, and write, including set_tool and set_default_tool, and how the types differ from Python.
owner: fabot-core
updated: 2026-12-29
---

# Frames

`robot.frames()` returns `fabot::client::FrameSystem&`, the C++ SDK's coordinate-transform interface. It picks its own transport: when the robot runs on this host it reads the shared-memory region directly, and when it does not it goes through the `fabot_tf` service. Callers never choose.

Header: `fabot_client_cpp/frames.hpp` (TF types live in `tf_runtime.hpp`).

## Type differences from Python

The method names now match. Results are still `fabot::tf::Result` / `fabot::tf::Status`, and writes take `fabot::tf::EdgeRecord` rather than Python's `(parent, child, transform)`.

| Method | Signature notes |
|--------|-----------------|
| `lookup(target, source, stamp_ns = 0)` | `Result<Transform3d>` |
| `lookup_full(target, target_stamp, source, source_stamp, fixed)` | `Result<Transform3d>` |
| `can_transform(target, source, stamp_ns = 0)` | `bool` |
| `wait_for_transform(target, source, timeout = 1s, stamp_ns = 0)` | `Result<Transform3d>`. On this host it retries "not found" and "lookup timeout"; other errors return immediately. Across hosts the whole budget is one query |
| `list_frames()` | `std::vector<std::string>` |
| `to_mermaid()` | `std::string`, Mermaid `graph TD` |
| `tree()` | `TransformBuffer`, the same as `merged(true)`: the latest sample on each edge |
| `transform(pose, target)` | `Result<Transform3d>`; the pose must already be a `Transform3d` |
| `transform_pose(pose, target, end_frame = {}, current_end_frame = {}, stamp_ns = 0)` | `Result<Transform3d>` |
| `transform_points(points, target, source, stamp_ns = 0)` | `Result<std::vector<Vec3>>` |
| `deproject_pixel(u, v, depth_m, intrinsics, target = {}, source = {}, stamp_ns = 0)` | `Result<Vec3>`. `intrinsics` is `PinholeIntrinsics`. A `target` requires `source` |
| `project_depth_to_frame(...)` | Static, `Result<Vec3>` |

`merged()` is still there. With no argument it decodes the history ring; `merged(true)` matches `tree()`. See [Differences from Python](../usage/testing/migration.md) for the type comparison.

## API overview

| Name | Kind | Meaning |
|------|------|---------|
| `lookup(target, source, stamp_ns)` | Command | Look up one transform; `stamp_ns = 0` takes only the newest sample per edge |
| `lookup_full(target, target_stamp, source, source_stamp, fixed)` | Command | Lookup with a timestamp on each side |
| `can_transform(target, source, stamp_ns)` | Command | Whether a usable transform exists |
| `set_frame(record, persist = false)` | Command | When `persist` is false, publish then write the local graph. When true, persist the edge |
| `set_tool(side, record, persist = false)` | Command | `side` is `"left"` or `"right"`. Writes the edge at calibration authority, then records that side's tool |
| `set_default_tool(side, tool, persist = true)` | Command | Writes no edge. An empty `tool` is the flange. Requires a connected robot |
| `apply_calibration(record, persist = false)` | Command | Sets `authority` to `UserCalibrated`, then calls `set_frame` |
| `scoped_frame(record)` | RAII | Temporary override restored when the scope ends. Not persisted |
| `local()` | — | The local graph (`TransformBuffer`, i.e. `fabot::tf::FrameGraph`) |
| `merged(latest_only)` | — | Shared/remote graph with local edges overlaid |

The return type is `fabot::tf::Result<T>`, not `fabot::client::Result`:

```cpp
struct Status
{
    std::uint32_t code{0};
    std::string detail;
    explicit operator bool() const noexcept;   // true when code == 0
};

template <typename T>
struct Result
{
    Status status;
    T value{};
    explicit operator bool() const noexcept;
};
```

## Looking up a transform

```cpp
auto result = robot.frames().lookup("left_tcp", "base_link", 0);
if (result) {
    const auto& t = result.value;
    std::cout << t.translation.x << ' ' << t.translation.y << ' '
              << t.translation.z << '\n';
} else {
    std::cerr << "lookup failed: " << result.status.detail << '\n';
}
```

`stamp_ns = 0` means "newest sample per edge", with no time interpolation. With a non-zero stamp:

- Reading the local region on the same host decodes the history ring;
- Across hosts the stamp must be on the robot's `robot_monotonic` clock, and the query goes to the server so it can decode the history ring there.

## Frame objects

`Transform` (alias `Transform3d`):

| Field | Type | Meaning |
|-------|------|---------|
| `target_frame` / `source_frame` | `std::string` | Target and source frame |
| `translation` | `Vec3` | Translation in metres |
| `rotation` | `Quat` | Quaternion, `w` defaults to 1 |
| `stamp_ns` | `std::uint64_t` | Timestamp |

Methods: `identity(frame, stamp_ns)`, `validate()`, `compose(other)`, `inverse()`, `interpolate(other, alpha)`.

`TransformBuffer` is `fabot::tf::FrameGraph`. Common queries:

| Method | Meaning |
|--------|---------|
| `frames()` | All frame names (`std::vector<std::string>`) |
| `known(frame)` | Whether a frame exists |
| `edge(child)` | Fetch one edge |
| `lookup(target, source, stamp_ns)` | Query on this graph |
| `left_tcp()` / `right_tcp()` | Current tool frame per side |
| `clock_domain()` / `boot_id()` | Clock domain and boot id |

## Writing frames

```cpp
fabot::tf::EdgeRecord record;
record.parent = "base_link";
record.child  = "my_tool";
record.kind   = fabot::tf::Kind::Static;
record.publisher = "my_app";
record.history.push_back({0, 0.1, 0.0, 0.2, 0.0, 0.0, 0.0, 1.0});
// Sample field order: stamp_ns, tx, ty, tz, qx, qy, qz, qw

auto status = robot.frames().set_frame(record);          // persist defaults to false: local overlay
if (!status) {
    std::cerr << status.detail << '\n';
}
robot.frames().set_frame(record, /*persist=*/true);     // write the robot's tree
```

When `persist` is false and a `Publisher` is installed, that callback runs before the local graph is updated. When `persist` is true the edge is persisted; with no connected robot the status detail is "frame persistence requires a connected Robot". Persistent writes can also go through `robot.services().tf()`. See [TF service](./services/tf.md). The client `FrameSystem` is still the subject of this page.

```cpp
fabot::tf::EdgeRecord tool;
tool.parent = "right_eef";
tool.child = "right_tcp";
tool.kind = fabot::tf::Kind::Static;
tool.history.push_back({0, 0.0, 0.0, 0.18, 0.0, 0.0, 0.0, 1.0});
robot.frames().set_tool("right", tool);
robot.frames().set_default_tool("right", "right_tcp");
robot.frames().set_default_tool("right", "");           // empty name is the flange
```

For a temporary override use `scoped_frame`; leaving the scope restores the previous edge:

```cpp
{
    auto scoped = robot.frames().scoped_frame(record);
    // lookups inside this block see the override
}
// restored here
```

## The merged graph

`merged()` overlays local edges onto the shared/remote tree:

```cpp
auto graph = robot.frames().merged();
for (const auto& name : graph.frames()) {
    std::cout << name << '\n';
}
```

`merged(true)` keeps only the newest sample per edge, skipping history decoding.

:::note Remote lookups are one round trip each
Across hosts every `lookup` is one LAN RPC, and `merged()` fetches the whole tree once. For batch work, take one transform and reuse it locally rather than querying per point.
:::

## Matrix and pose conversions

`<fabot/frames.hpp>` provides local conversions matching Python's `fabot.frames.matrix_to_pose` and `pose_to_matrix` (no robot connection required); they are also exposed as static helpers on `fabot::FrameSystem` / `robot.frames()`:

```cpp
#include <fabot/frames.hpp>
#include <iostream>

const auto pose = fabot::frames::matrix_to_pose({
    {1, 0, 0, 1.5}, {0, 1, 0, -2.0}, {0, 0, 1, 0.5}, {0, 0, 0, 1}});
if (!pose) {
    std::cerr << std::hex << pose.status.code << ' ' << pose.status.detail << '\n';
} else {
    const auto& [translation, rotation] = pose.value; // Vec3 + Quat (x, y, z, w)
    const auto matrix = fabot::frames::pose_to_matrix(translation, rotation);
    // matrix.value is fabot::frames::Matrix4 (row-major 4x4)
}
```

- Matrices are passed row-major as nested `std::array`, `std::vector`, or C arrays. A 3×3 rotation matrix yields zero translation; a 4×4 homogeneous matrix reads translation from the last column and validates bottom row `[0, 0, 0, 1]` and an orthonormal rotation block (`det = +1`).
- `pose_to_matrix` normalizes the quaternion and returns `fabot::tf::Result<fabot::frames::Matrix4>`; `matrix_to_pose` returns `fabot::tf::Result<fabot::frames::Pose>`. Always check the `Result` before reading `.value`.

## Failure codes

TF query failures use codes in the `fabot::tf` namespace, separate from the diagnostic-code system:

| Constant | Meaning |
|----------|---------|
| `kFrameNotFound` | Frame does not exist |
| `kFrameDisconnected` | The two frames are not connected |
| `kFrameExtrapolation` | Timestamp outside the buffer window |
| `kFrameMismatch` | Frame mismatch |
| `kFrameCycleDetected` | A cycle exists in the graph |
| `kFrameAuthorityDenied` | Insufficient authority |
| `kFrameInvalidQuaternion` | Invalid quaternion |
| `kFrameClockDomainMismatch` | Clock-domain mismatch |
| `kFrameLookupTimeout` | Lookup timed out |

## Waiting for a transform

```cpp
auto ready = robot.frames().wait_for_transform(
    "left_tcp", "base_link", std::chrono::seconds{1});
if (!ready) {
    std::cerr << ready.status.detail << '\n';
}
```

On this host, a missing name (`kFrameNotFound`) or a lookup timeout (`kFrameLookupTimeout`) is retried until the deadline. Other errors return immediately. Across hosts the whole budget is one query. List names with `list_frames()`, and take the latest tree with `tree()`.

## See Also

- [Differences from Python](../usage/testing/migration.md): the complete frames comparison
- [The Robot Facade](./robot.md): how to get `frames()`
- [Frames & Transforms](../../python/usage/data/frames.md): the conceptual page (written for Python; both SDKs share the same data)
