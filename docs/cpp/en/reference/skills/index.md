---
title: Skills Overview
status: draft
description: The C++ skill entries — robot.skills() returns six skill proxies, each deriving from its capability proxy and adding typed config read/write.
owner: fabot-core
updated: 2026-12-31
---

# Skills Overview

A skill is a higher-level semantic unit composed from several capabilities. In C++ each skill is a class deriving from the matching capability proxy (see `<fabot/skills.hpp>`), so it carries both the capability methods and its own config access. There are five skills today.

| Skill | Accessor | Config type | Page |
|-------|----------|-------------|------|
| `frame_align` | `robot.skills().frame_align()` | `fabot::skills::frame_align::FrameAlignConfig` | [FrameAlign](./frame_align.md) |
| `dataset_record` | `robot.skills().dataset_record()` | `fabot::skills::dataset_record::DatasetRecordConfig` | [DatasetRecord](./dataset_record.md) |
| `joystick_teleop` | `robot.skills().joystick_teleop()` | `fabot::skills::joystick_teleop::JoystickTeleopConfig` | [JoystickTeleop](./joystick_teleop.md) |
| `vr_teleop` | `robot.skills().vr_teleop()` | `fabot::skills::vr_teleop::VrTeleopConfig` | [VrTeleop](./vr_teleop.md) |
| `voice_aiui` | `robot.skills().voice_aiui()` | `fabot::skills::voice_aiui::VoiceAiuiConfig` | [VoiceAiui](./voice_aiui.md) |

## Shared shape

All five skills provide:

| Method | Meaning |
|--------|---------|
| `get_config()` | Read the current typed config |
| `set_config(cfg)` | Write the whole document back |
| Capability methods | Inherited from the capability proxy, callable directly on the returned reference |
| Shared skeleton | `health()` / `lifecycle()` / `faults()` / `self_check()` / `status()` / `ping()` |

```cpp
auto& sync = robot.skills().frame_align();
const auto config = sync.get_config();
```

:::note C++ returns wire types
Frame alignment returns `AlignedBundle` in both SDKs.
:::

## Resources

| Skill | Resource | Occupied by |
|-------|----------|-------------|
| `frame_align` | — | No Operations |
| `dataset_record` | — | No Operations |
| `vr_teleop` | `session_transition` | `open_session` |
| `voice_aiui` | `speaker` | `speak` |

## See Also

- [Platform Services Overview](../services/index.md): strategies, services, environments and typed config
- [Skills & Extensions](../../usage/configuration/skills.md): the conceptual view of skills
- [Teleop](../teleop.md)
