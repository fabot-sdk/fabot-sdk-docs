---
title: Frames Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Frames Example

Query and write coordinate transforms through `robot.frames()`. C++ has no `wait_for_transform` / `list_frames` / `tree`; the alternatives are below.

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
const auto graph = robot.frames().merged();
for (const auto& name : graph.frames()) {
    std::cout << name << '\n';
}
```

C++ has no `list_frames()`; use `merged().frames()`.

## Write a temporary edge

```cpp
fabot::tf::EdgeRecord edge;
edge.parent = "base_link";
edge.child = "calib_plate";
edge.kind = fabot::tf::Kind::Static;
edge.publisher = "my_app";
edge.history.push_back({0, 0.5, 0.0, 0.3, 0.0, 0.0, 0.0, 1.0});
// Sample field order: stamp_ns, tx, ty, tz, qx, qy, qz, qw

auto status = robot.frames().set_frame(edge);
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

C++ has no `wait_for_transform`; poll instead:

```cpp
const auto deadline = std::chrono::steady_clock::now() + std::chrono::seconds{5};
while (std::chrono::steady_clock::now() < deadline) {
    if (robot.frames().can_transform("left_tcp", "base_link")) {
        break;
    }
    std::this_thread::sleep_for(std::chrono::milliseconds{100});
}
```

## See also

- [Frames](../reference/frames.md): `FrameSystem` and the TF types
- [Time Bases and Coordinate Conventions](../usage/basics/conventions.md): units and orientation
