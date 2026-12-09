---
title: Screen Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Screen Example

Text, image and video display through `robot.screen()`. Write commands return `ScreenStatusApplied`.

> This page pairs with the [Python example](../../python/reference/screen.md). The full API table is in [Screen Example](../reference/screen.md).

## Show text

```cpp
const auto applied = robot.screen().show_text("Hello, fabot!");
if (applied.outcome && !applied.outcome->success) {
    std::cerr << applied.outcome->status_message << '\n';
}
```

## Show an image and play a video

```cpp
robot.screen().show_image("file:///opt/media/logo.png");
robot.screen().play_video("file:///opt/media/demo.mp4", /*loop=*/true);
```

The URI must be reachable from the robot side — it is a path, not a local file handle.

## Stop and set the battery badge

```cpp
robot.screen().set_battery(85);
robot.screen().stop();
```

## Read the current status

```cpp
const auto state = robot.screen().get_status();
// state.status->activity is an Activity (Idle / Image / Video)
```

## See also

- [Screen](../reference/screen.md)
- [Interaction](../index.md): screen, light and voice
