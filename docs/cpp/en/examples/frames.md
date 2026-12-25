---
title: Frames Example
status: draft
owner: fabot-core
updated: 2026-12-16
---

# Frames Example

Query and write coordinate transforms through `robot.frames()`. `list_frames`, `tree`, and `wait_for_transform` are all available.

> This page pairs with the [Python example](../../python/reference/frames.md). The full API table is in [Frames Example](../reference/frames.md).

## Look up one transform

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

`stamp_ns = 0` takes the newest sample per edge, with no interpolation.

## List every frame name

```cpp
for (const auto& name : robot.frames().list_frames()) {
    std::cout << name << '\n';
}
const auto tree = robot.frames().tree();
std::cout << tree.left_tcp() << ' ' << tree.right_tcp() << '\n';
```

## Write a temporary edge

```cpp
fabot::tf::EdgeRecord edge;
edge.parent = "base_link";
edge.child = "calib_plate";
edge.kind = fabot::tf::Kind::Static;
edge.publisher = "my_app";
edge.history.push_back({0, 0.5, 0.0, 0.3, 0.0, 0.0, 0.0, 1.0});
// Sample field order: stamp_ns, tx, ty, tz, qx, qy, qz, qw

auto status = robot.frames().set_frame(edge);   // local overlay
robot.frames().set_tool("right", edge);          // side is "left" or "right"
robot.frames().set_default_tool("right", "");    // empty name is the flange; writes no edge
```

## Override inside a scope

```cpp
{
    auto scoped = robot.frames().scoped_frame(edge);
    // lookups inside this block see the override
}
// restored on scope exit
```

## Wait for a transform

```cpp
auto ready = robot.frames().wait_for_transform(
    "left_tcp", "base_link", std::chrono::seconds{5});
if (ready) {
    std::cout << ready.value.translation.z << '\n';
}
```

## See also

- [Frames](../reference/frames.md): `FrameSystem` and the TF types
- [Time Bases and Coordinate Conventions](../usage/basics/conventions.md): units and orientation
