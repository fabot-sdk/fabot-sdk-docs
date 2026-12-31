---
title: Skills & Extensions
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Skills & Extensions

Besides the 15 capability modules, the SDK exposes **skills**: units that combine several capability slots into a higher-level semantic feature. Skills are reached through `robot.skills` and look like a capability proxy (`slot_id` / `handle` / `events` / `health()` / `lifecycle()` / `faults()` / `ping()` plus config access), but they operate a skill unit on the robot rather than a single capability slot.

| Skill | Entry | Purpose |
|-------|-------|---------|
| Frame alignment | `robot.skills.frame_align` | Automatically align local streams |
| Dataset record | `robot.skills.dataset_record` | Select recording streams with `sources_json` |
| Joystick teleop | `robot.skills.joystick_teleop` | Joystick start, stop and status |
| VR teleop | `robot.skills.vr_teleop` | VR preview and following |
| Voice semantics | `robot.skills.voice_aiui` | Transcripts, intents and synthesized speech on top of the `voice` hardware capability |

## Checking availability

Whether a skill is deployed and enabled comes from the robot configuration. Check `is_available` (a read-only property) before calling anything else:

```python
from fabot import Robot

with Robot.connect("127.0.0.1", 7557) as robot:
    if robot.skills.frame_align.is_available:
        print(robot.skills.frame_align.list_sources())
```

`is_available` is `True` when the skill slot is enabled with an adapter bound; if no configuration is readable it falls back to checking whether the handle is valid.

## Voice semantics (voice_aiui)

Adds transcripts, intent recognition and synthesized speech on top of the `voice` hardware capability. Capture and playback of raw audio stay in [Voice](../../reference/voice.md); this skill handles the semantics.

```python
robot.skills.voice_aiui.speak(text: str, *, speaker_id: str = "") -> SpeakOperation
robot.skills.voice_aiui.stop(*, timeout_ms: int = 1000) -> StatusApplied
robot.skills.voice_aiui.list_speakers(*, timeout_ms: int = 3000) -> SpeakerList
robot.skills.voice_aiui.set_speaker(speaker_id: str, *, timeout_ms: int = 1000) -> StatusApplied
robot.skills.voice_aiui.set_speaking_rate(speaking_rate: float, *, timeout_ms: int = 1000) -> StatusApplied
robot.skills.voice_aiui.set_auto_answer(enabled: bool, *, timeout_ms: int = 1000) -> SettingsApplied
robot.skills.voice_aiui.set_play_intent_audio(enabled: bool, *, timeout_ms: int = 1000) -> SettingsApplied
robot.skills.voice_aiui.get_settings(*, timeout_ms: int = 1000) -> SettingsApplied
robot.skills.voice_aiui.get_status(*, timeout_ms: int = 1000) -> StatusApplied
robot.skills.voice_aiui.transcript(qos_profile: str = "latest") -> TranscriptChannel
robot.skills.voice_aiui.intent(qos_profile: str = "latest") -> IntentChannel
```

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `str` | (required) | Text to speak |
| `speaker_id` | `str` | `""` | Speaker id; empty keeps the current speaker |
| `speaking_rate` | `float` | (required) | Speech rate multiplier |
| `enabled` | `bool` | (required) | Auto-answer / intent-audio toggle |

| Member | Description |
|--------|-------------|
| `speak(...)` | Synthesize and play, returning a pollable, cancelable `SpeakOperation` |
| `transcript()` | Transcript stream with `TranscriptEvent` payloads |
| `intent()` | Intent stream with `IntentEvent` payloads |
| `stop()` | Interrupt the current playback |
| `list_speakers()` / `set_speaker()` | List and select speakers |
| `set_speaking_rate()` | Speech rate |
| `set_auto_answer()` / `set_play_intent_audio()` / `get_settings()` | Auto-answer, intent audio and settings |
| `get_status()` | Skill status snapshot |

```python
aiui = robot.skills.voice_aiui
if aiui.is_available:
    for event in aiui.intent().frames(poll_timeout_ms=200, timeout_ms=10000):
        print(event.payload.intent_id, event.payload.transcript)
        break
    aiui.speak("Okay, heading to the charging dock.").wait(timeout=10.0)
```

:::note Boundary with the hardware capability
`robot.voice` manages the microphone and speaker themselves (volume, mute, wake word, raw audio streams); `robot.skills.voice_aiui` manages the semantics (transcripts, intents, synthesis). Both can be used together.
:::

## Frame alignment (frame_align)

Use [FrameAlign](../../reference/skills/frame_align.md) to obtain an `AlignedBundle` with `capture` or subscribe with `bundles`. Disable `wait_for_fresh` for cache-only reads.

Set the shared rate with `alignment.fps` (default 30).

## Dataset record (dataset_record)

[Dataset recording](../../reference/skills/dataset_record.md) starts with `start_episode` and a dataset ID. Stop using the returned episode ID. No session is required.

## Joystick teleop (joystick_teleop)

Read [joystick status](../../reference/skills/joystick_teleop.md) with `status()`. Both `start()` and `stop()` are synchronous. Select a device with `joystick.joy_device`.

## VR teleop (vr_teleop)

[VR teleop](../../reference/skills/vr_teleop.md) requires XRT. Open a preview with `protocol_major=3`. The default `execution_path` is `PREVIEW`.

## Adding a custom skill

A skill is an independent unit on the robot, configured through config domains exactly like a capability adapter. Recognizing a skill on the application side needs deployment and configuration on the robot. The SDK only exposes the generated skill entries (`frame_align`, `dataset_record`, `joystick_teleop`, `vr_teleop`, and `voice_aiui` today). See [Configuration](./configuration.md) for the config-domain mechanics.

## Related

- Skill API reference (signatures, types and status fields): [Skills Overview](../../index.md)
- Reading and writing capability config domains: [Configuration](./configuration.md)
- Managing platform services (process level): [Platform Services](./services.md)
- Camera hardware and streams: [Camera](../../reference/camera.md)
- Voice hardware and streams: [Voice](../../reference/voice.md)
