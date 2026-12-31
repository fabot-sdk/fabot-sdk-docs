---
title: Skills and Extensions
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Skills and Extensions

`robot.skills()` exposes five skills, each a class deriving from its capability proxy plus typed config.

> This page pairs path-for-path with the [Python page](../../../python/usage/configuration/skills.md); the content here covers the C++ SDK.

## Available skills

| Skill | Accessor | Capability |
|-------|----------|------------|
| `frame_align` | `robot.skills().frame_align()` | Automatically align local streams |
| `dataset_record` | `robot.skills().dataset_record()` | Select recording streams with `sources_json` |
| `joystick_teleop` | `robot.skills().joystick_teleop()` | Joystick start, stop and status |
| `vr_teleop` | `robot.skills().vr_teleop()` | VR preview and following |
| `voice_aiui` | `robot.skills().voice_aiui()` | Transcription, intent and semantic speech |

## Shape

```cpp
auto& sync = robot.skills().frame_align();

const auto groups = sync.list_sources();
const auto config = sync.get_config();
sync.set_config(config);
```


Use [FrameAlign](../../reference/skills/frame_align.md) to obtain an `AlignedBundle` with `capture` or subscribe with `bundles`. Disable `wait_for_fresh` for cache-only reads.

[Dataset recording](../../reference/skills/dataset_record.md) starts with `start_episode` and a dataset ID. Stop using the returned episode ID. No session is required.

Read [joystick status](../../reference/skills/joystick_teleop.md) with `status()`. Both `start()` and `stop()` are synchronous. Select a device with `joystick.joy_device`.

[VR teleop](../../reference/skills/vr_teleop.md) requires XRT. Open a preview with `protocol_major=3`. The default `execution_path` is `PREVIEW`.

## Enabling and configuring

Skill enablement lives in the typed config:

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("frame_align", false);
robot.typed_configuration().apply(config);
```

`false` is always written; unknown ids are rejected.

## Differences from Python

Use [FrameAlign](../../reference/skills/frame_align.md) to obtain an `AlignedBundle` with `capture` or subscribe with `bundles`. Disable `wait_for_fresh` for cache-only reads.

## See also

- [Skills Overview](../../reference/skills/index.md)
- [FrameAlign](../../reference/skills/frame_align.md)
- [DatasetRecord](../../reference/skills/dataset_record.md)
- [JoystickTeleop](../../reference/skills/joystick_teleop.md)
- [VrTeleop](../../reference/skills/vr_teleop.md)
- [VoiceAiui](../../reference/skills/voice_aiui.md)


