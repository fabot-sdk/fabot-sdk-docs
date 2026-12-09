---
title: Skills and Extensions
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Skills and Extensions

`robot.skills()` exposes two skills, each a class deriving from its capability proxy plus typed config.

> This page pairs path-for-path with the [Python page](../../../python/usage/configuration/skills.md); the content here covers the C++ SDK.

## Available skills

| Skill | Accessor | Capability |
|-------|----------|------------|
| `camera_sync` | `robot.skills().camera_sync()` | Multi-camera pairing by timestamp |
| `voice_aiui` | `robot.skills().voice_aiui()` | Transcription, intent and semantic speech |

## Shape

```cpp
auto& sync = robot.skills().camera_sync();

const auto groups = sync.get_sync_groups();
const auto config = sync.get_config();
sync.set_config(config);
```

Because a skill derives from the capability proxy, capability methods are callable directly — for example `capture_synced` on `camera_sync` and `speak` on `voice_aiui`.

## Enabling and configuring

Skill enablement lives in the typed config:

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("camera_sync", false);
robot.typed_configuration().apply(config);
```

`false` is always written; unknown ids are rejected.

## Differences from Python

Python hydrates a skill's `client_projection` into friendly shapes; C++ returns the wire types (such as `SyncedFrameSetWire`), with fields taken from the generated header.

## See also

- [Skills Overview](../../reference/skills/index.md)
- [CameraSync](../../reference/skills/camera_sync.md)
- [VoiceAiui](../../reference/skills/voice_aiui.md)

## See also


