---
title: Time Bases and Coordinate Conventions
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Time Bases and Coordinate Conventions

Units, poses, orientation, timestamps and joint order. These conventions are identical to Python; both SDKs share the same data.

> This page pairs path-for-path with the [Python page](../../../python/usage/basics/conventions.md); the content here covers the C++ SDK.

## Units

| Quantity | Unit |
|----------|------|
| Length | metres |
| Angle | radians |
| Joint angles | radians |
| Timestamps | nanoseconds (`stamp_ns`) |
| Durations / timeouts | milliseconds (`std::chrono::milliseconds` in C++) |

Always pass `std::chrono::milliseconds` rather than a bare integer — the type will not convert implicitly.

## Poses

`Pose3d` fields:

| Field | Type | Meaning |
|-------|------|---------|
| `x` / `y` / `z` | `double` | Position in metres |
| `qx` / `qy` / `qz` / `qw` | `double` | Quaternion; `qw` defaults to 1 |
| `frame_id` | `std::string` | Reference frame; empty means the slot default |
| `stamp_ns` | `std::uint64_t` | Timestamp; 0 means latest |

`Pose2d` (chassis) uses `x` / `y` / `theta`.

## Orientation

Frame orientation and quaternion conventions match Python — see "Frame orientation" in the [Python conventions page](../../../python/usage/basics/conventions.md). C++ has no standalone `Transform3d` algebra function set; do the maths through the members of `fabot::tf::Transform` (`compose` / `inverse` / `interpolate`).

## Timestamps and clocks

- `stamp_ns = 0`: newest sample, no interpolation;
- A non-zero stamp: on the same host it decodes the history ring; across hosts it must be on the robot's `robot_monotonic` clock;
- Out-of-range queries return `fabot::tf::kFrameExtrapolation`.

## Joint order

Joint array order and length depend on the capability and model — never assume a fixed length. Read `positions.size()` from one `get_joint()` call as the source of the dimension.

## See also

- [Frames and Transforms](../data/frames.md): the C++ `FrameSystem`
- [Frames reference](../../reference/frames.md): the TF types
- [Python conventions page](../../../python/usage/basics/conventions.md): the full conceptual description

## See also

- [Frames and Transforms](../data/frames.md)
- [Frames reference](../../reference/frames.md)
- [Python conventions page](../../../python/usage/basics/conventions.md)
