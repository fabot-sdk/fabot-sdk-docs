---
title: Screen
status: draft
description: C++ screen interface: text, image and video display plus the battery badge.
owner: fabot-core
updated: 2026-12-09
---

# Screen

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/screen.md) of the same name.

Text / image / video display, plus a battery badge. No Operations, no channels.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `show_text` | Command | 1000 ms | Show one line of text |
| `show_image` | Command | 3000 ms | Show an image (by URI) |
| `play_video` | Command | 3000 ms | Play a video, `loop` defaults to true |
| `stop` | Command | 1000 ms | Stop the current content |
| `get_status` | Command | 1000 ms | Current state `ScreenStatusApplied` |
| `set_battery` | Command | 1000 ms | Set the battery badge |
| `get_state` | Command | 1000 ms | Alias of `get_status` |

Write commands return `ScreenStatusApplied`, holding `outcome` (`Outcome` with `success` / `status_message`) and `status` (a `ScreenStatus` snapshot).

```cpp
using namespace std::chrono_literals;
const auto applied = robot.screen().show_text("Hello, fabot!", 2000ms);
if (applied.outcome && !applied.outcome->success) {
    std::cerr << applied.outcome->status_message << '\n';
}
```

`show_image` and `play_video` take a URI, not a local file handle — the path must be reachable from the robot side.

## See also

- [C++ API Reference Overview](./index.md)
