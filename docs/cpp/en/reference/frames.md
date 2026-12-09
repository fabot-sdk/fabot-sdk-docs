---
title: Frames
status: draft
description: The C++ SDK FrameSystem — lookup, lookup_full, can_transform, set_frame, scoped_frame, local and merged; TfRemote switching between shared-memory and remote queries; and the gaps versus Python.
owner: fabot-core
updated: 2026-12-09
---

# Frames

`robot.frames()` returns `fabot::client::FrameSystem&`, the C++ SDK's coordinate-transform interface. It picks its own transport: when the robot runs on this host it reads the shared-memory region directly, and when it does not it goes through the `fabot_tf` service. Callers never choose.

Header: `fabot_client_cpp/frames.hpp` (TF types live in `tf_runtime.hpp`).

## Heads-up: fewer methods than Python

Python's `FrameSystem` has `wait_for_transform`, `list_frames` and `tree`; C++ currently has **none** of them. Equivalents:

| You want | Python | C++ |
|----------|--------|-----|
| Whole tree | `frames.tree()` | `frames().merged()` |
| All frame names | `frames.list_frames()` | `frames().merged().frames()` |
| Wait for a transform | `frames.wait_for_transform(...)` | Poll `lookup` yourself (below) |

The full comparison is in [Differences from Python](../usage/testing/migration.md).

## API overview

| Name | Kind | Meaning |
|------|------|---------|
| `lookup(target, source, stamp_ns)` | Command | Look up one transform; `stamp_ns = 0` takes only the newest sample per edge |
| `lookup_full(target, target_stamp, source, source_stamp, fixed)` | Command | Lookup with a timestamp on each side |
| `can_transform(target, source, stamp_ns)` | Command | Whether a usable transform exists |
| `set_frame(record)` | Command | Publish through the publisher, then write the local graph |
| `scoped_frame(record)` | RAII | Temporary override that restores on scope exit |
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

auto status = robot.frames().set_frame(record);
if (!status) {
    std::cerr << status.detail << '\n';
}
```

`set_frame` publishes through the `Publisher` first (writing the shared region on-host, or `fabot_tf.set_frame` across hosts), then writes the local graph.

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

C++ has no `wait_for_transform`; poll instead:

```cpp
bool wait_for(fabot::client::FrameSystem& frames,
              std::string_view target, std::string_view source,
              std::chrono::milliseconds budget)
{
    const auto deadline = std::chrono::steady_clock::now() + budget;
    while (std::chrono::steady_clock::now() < deadline) {
        if (frames.can_transform(target, source)) {
            return true;
        }
        std::this_thread::sleep_for(std::chrono::milliseconds{50});
    }
    return false;
}
```

Across hosts each `can_transform` is a round trip, so do not poll too tightly.

## See also

- [Differences from Python](../usage/testing/migration.md): the complete frames comparison
- [The Robot Facade](./robot.md): how to get `frames()`
- [Frames & Transforms](../../python/usage/data/frames.md): the conceptual page (written for Python; both SDKs share the same data)
