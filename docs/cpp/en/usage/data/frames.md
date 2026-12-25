---
title: Frames and Transforms
status: draft
owner: fabot-core
updated: 2026-12-16
---

# Frames and Transforms

Querying, writing and merging the coordinate tree. C++ method names now match Python; the differences are the result types and `EdgeRecord`.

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

robot.frames().set_frame(edge);                 // persist defaults to false: local overlay
robot.frames().set_frame(edge, true);           // persist; robot.services().tf() is the other write path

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

The methods are all present. C++ returns `fabot::tf::Result` / `Status`, and writes take an `EdgeRecord`.

| Capability | C++ |
|------------|-----|
| Latest whole tree | `tree()`, same as `merged(true)` |
| Frame names | `list_frames()` |
| Wait for a transform | `wait_for_transform(target, source, timeout, stamp_ns = 0)` |
| Tool edge | `set_tool(side, record, persist = false)` |
| Default end | `set_default_tool(side, tool, persist = true)`; an empty `tool` is the flange |

Persistent writes can also go through `robot.services().tf()`. See [TF service](../../reference/services/tf.md). The client `FrameSystem` is still the subject of this page.

## Failure codes

TF failures use codes in the `fabot::tf` namespace, separate from the diagnostic-code system: `kFrameNotFound` / `kFrameDisconnected` / `kFrameExtrapolation` / `kFrameMismatch` / `kFrameCycleDetected` / `kFrameAuthorityDenied` / `kFrameInvalidQuaternion` / `kFrameClockDomainMismatch` / `kFrameLookupTimeout`.

## See also

- [Frames](../../reference/frames.md): the full `FrameSystem` and TF reference
- [Frames example](../../examples/frames.md): runnable snippets
- [Time Bases and Coordinate Conventions](../basics/conventions.md)

## See also


