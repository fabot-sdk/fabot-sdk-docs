---
title: Frames and Transforms
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Frames and Transforms

Querying, writing and merging the coordinate tree. The C++ `FrameSystem` is missing three Python methods — see below.

> This page pairs path-for-path with the [Python page](../../../python/usage/data/frames.md); the content here covers the C++ SDK.

## Querying

```cpp
auto r = robot.frames().lookup("left_tcp", "base_link", 0);
if (r) {
    const auto& t = r.value;
    // t.translation / t.rotation / t.stamp_ns
} else {
    std::cerr << r.status.detail << '\n';
}
```

`stamp_ns = 0` takes the newest sample; a stamped query decodes the history ring on the same host and goes to the service across hosts.

## Writing and scoping

```cpp
fabot::tf::EdgeRecord edge;
edge.parent = "base_link";
edge.child = "calib_plate";
edge.kind = fabot::tf::Kind::Static;
edge.publisher = "my_app";
edge.history.push_back({0, 0.5, 0.0, 0.3, 0.0, 0.0, 0.0, 1.0});

robot.frames().set_frame(edge);            // persisted

{
    auto scoped = robot.frames().scoped_frame(edge);   // override for this scope
}
```

`Sample` field order is fixed: `stamp_ns, tx, ty, tz, qx, qy, qz, qw`.

## The merged graph

```cpp
const auto graph = robot.frames().merged();       // shared/remote tree plus local edges
for (const auto& name : graph.frames()) { /* … */ }
```

## Differences from Python

| Capability | Python | C++ |
|------------|--------|-----|
| Whole tree | `tree()` | `merged()` |
| Frame names | `list_frames()` | `merged().frames()` |
| Wait for a transform | `wait_for_transform()` | Poll `can_transform` |

## Failure codes

TF failures use codes in the `fabot::tf` namespace, separate from the diagnostic-code system: `kFrameNotFound` / `kFrameDisconnected` / `kFrameExtrapolation` / `kFrameMismatch` / `kFrameCycleDetected` / `kFrameAuthorityDenied` / `kFrameInvalidQuaternion` / `kFrameClockDomainMismatch` / `kFrameLookupTimeout`.

## See also

- [Frames](../../reference/frames.md): the full `FrameSystem` and TF reference
- [Frames example](../../examples/frames.md): runnable snippets
- [Time Bases and Coordinate Conventions](../basics/conventions.md)

## See also


