---
title: Skills Overview
status: draft
description: The C++ skill entries — robot.skills() returns two skill proxies, each deriving from its capability proxy and adding typed config read/write.
owner: fabot-core
updated: 2026-12-09
---

# Skills Overview

A skill is a higher-level semantic unit composed from several capabilities. In C++ each skill is a class deriving from the matching capability proxy (see `<fabot/skills.hpp>`), so it carries both the capability methods and its own config access.

| Skill | Accessor | Config type | Page |
|-------|----------|-------------|------|
| `camera_sync` | `robot.skills().camera_sync()` | `fabot::skills::camera_sync::CameraSyncConfig` | [CameraSync](./camera_sync.md) |
| `voice_aiui` | `robot.skills().voice_aiui()` | `fabot::skills::voice_aiui::VoiceAiuiConfig` | [VoiceAiui](./voice_aiui.md) |

## Shared shape

Both skills provide:

| Method | Meaning |
|--------|---------|
| `get_config()` | Read the current typed config |
| `set_config(cfg)` | Write the whole document back |
| Capability methods | Inherited from the capability proxy, callable directly on the returned reference |
| Shared skeleton | `health()` / `get_lifecycle()` / `get_faults()` / `self_check()` / `get_slot_status()` / `ping()` |

```cpp
auto& sync = robot.skills().camera_sync();
const auto config = sync.get_config();
```

:::note C++ returns wire types
The Python product layer hydrates a skill's `client_projection` into friendly shapes; C++ returns the wire types directly (for example `SyncedFrameSetWire`). Take field names from the generated header.
:::

## See also

- [Skills, Services and Typed Configuration](../../index.md): strategies, services, environments and typed config
- [Skills & Extensions](../../usage/configuration/skills.md): the conceptual view of skills
