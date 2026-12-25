---
title: Skills Overview
status: draft
description: The C++ skill entries — robot.skills() returns six skill proxies, each deriving from its capability proxy and adding typed config read/write.
owner: fabot-core
updated: 2026-12-24
---

# Skills Overview

A skill is a higher-level semantic unit composed from several capabilities. In C++ each skill is a class deriving from the matching capability proxy (see `<fabot/skills.hpp>`), so it carries both the capability methods and its own config access. There are six skills today.

| Skill | Accessor | Config type | Page |
|-------|----------|-------------|------|
| `camera_sync` | `robot.skills().camera_sync()` | `fabot::skills::camera_sync::CameraSyncConfig` | [CameraSync](./camera_sync.md) |
| `frame_align` | `robot.skills().frame_align()` | `fabot::skills::frame_align::FrameAlignConfig` | [FrameAlign](./frame_align.md) |
| `dataset_record` | `robot.skills().dataset_record()` | `fabot::skills::dataset_record::DatasetRecordConfig` | [DatasetRecord](./dataset_record.md) |
| `joystick_teleop` | `robot.skills().joystick_teleop()` | `fabot::skills::joystick_teleop::JoystickTeleopConfig` | [JoystickTeleop](./joystick_teleop.md) |
| `vr_teleop` | `robot.skills().vr_teleop()` | `fabot::skills::vr_teleop::VrTeleopConfig` | [VrTeleop](./vr_teleop.md) |
| `voice_aiui` | `robot.skills().voice_aiui()` | `fabot::skills::voice_aiui::VoiceAiuiConfig` | [VoiceAiui](./voice_aiui.md) |

## Shared shape

All six skills provide:

| Method | Meaning |
|--------|---------|
| `get_config()` | Read the current typed config |
| `set_config(cfg)` | Write the whole document back |
| Capability methods | Inherited from the capability proxy, callable directly on the returned reference |
| Shared skeleton | `health()` / `lifecycle()` / `faults()` / `self_check()` / `status()` / `ping()` |

```cpp
auto& sync = robot.skills().camera_sync();
const auto config = sync.get_config();
```

:::note C++ returns wire types
The Python product layer hydrates a skill result into friendly shapes; C++ returns the wire types directly (for example `SyncedFrameSetWire` and `AlignedBundleWire`). Take field names from the generated header.
:::

## Resources

| Skill | Resource | Occupied by |
|-------|----------|-------------|
| `camera_sync` | — | No Operations |
| `frame_align` | — | No Operations |
| `dataset_record` | — | No Operations |
| `joystick_teleop` | `session_transition` | `start`, `enable`, `resume` |
| `vr_teleop` | `session_transition` | `open_session`, `calibrate`, `acquire_control` |
| `voice_aiui` | `speaker` | `speak` |

## See also

- [Skills, Services and Typed Configuration](../../index.md): strategies, services, environments and typed config
- [Skills & Extensions](../../usage/configuration/skills.md): the conceptual view of skills
- [Teleop](../teleop.md)
