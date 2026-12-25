---
title: Skills and Extensions
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Skills and Extensions

`robot.skills()` exposes six skills, each a class deriving from its capability proxy plus typed config.

> This page pairs path-for-path with the [Python page](../../../python/usage/configuration/skills.md); the content here covers the C++ SDK.

## Available skills

| Skill | Accessor | Capability |
|-------|----------|------------|
| `camera_sync` | `robot.skills().camera_sync()` | Multi-camera pairing by timestamp |
| `frame_align` | `robot.skills().frame_align()` | Align several sensors to one instant using a configured view |
| `dataset_record` | `robot.skills().dataset_record()` | Record a dataset from frame-align views; sensors only |
| `joystick_teleop` | `robot.skills().joystick_teleop()` | Joystick preview and takeover |
| `vr_teleop` | `robot.skills().vr_teleop()` | VR preview and takeover |
| `voice_aiui` | `robot.skills().voice_aiui()` | Transcription, intent and semantic speech |

## Shape

```cpp
auto& sync = robot.skills().camera_sync();

const auto groups = sync.get_sync_groups();
const auto config = sync.get_config();
sync.set_config(config);
```

Because a skill derives from the capability proxy, capability methods are callable directly — for example `capture_synced` on `camera_sync`, `capture` on `frame_align`, and `speak` on `voice_aiui`.

The frame-alignment entry is `robot.skills().frame_align()`. One capture uses `capture` and returns `AlignedBundleWire`. Continuous shared-memory reads on the same host use the `AlignSession` from `robot.align()`, which is not the skill proxy. The config type is `fabot::skills::frame_align::FrameAlignConfig`. Signatures and the session methods are in [FrameAlign](../../reference/skills/frame_align.md).

The dataset-record entry is `robot.skills().dataset_record()`. Open a session with `open_session`. Recording reads sensors only and sends no motion commands. See [DatasetRecord](../../reference/skills/dataset_record.md).

The joystick-teleop entry is `robot.skills().joystick_teleop()`. Read `get_capabilities` and `status` first. `start` opens a preview session; real-robot follow is off by default. See [JoystickTeleop](../../reference/skills/joystick_teleop.md).

The VR-teleop entry is `robot.skills().vr_teleop()`. `open_session` requires `protocol_major` on the request. The default grant is preview. Onboard PICO preview needs the `xrt` platform service. See [VrTeleop](../../reference/skills/vr_teleop.md).

## Enabling and configuring

Skill enablement lives in the typed config:

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("camera_sync", false);
robot.typed_configuration().apply(config);
```

`false` is always written; unknown ids are rejected.

## Differences from Python

Python hydrates a skill result into friendly shapes; C++ returns the wire types (such as `SyncedFrameSetWire` and `AlignedBundleWire`), with fields taken from the generated header.

## See also

- [Skills Overview](../../reference/skills/index.md)
- [CameraSync](../../reference/skills/camera_sync.md)
- [FrameAlign](../../reference/skills/frame_align.md)
- [DatasetRecord](../../reference/skills/dataset_record.md)
- [JoystickTeleop](../../reference/skills/joystick_teleop.md)
- [VrTeleop](../../reference/skills/vr_teleop.md)
- [VoiceAiui](../../reference/skills/voice_aiui.md)


