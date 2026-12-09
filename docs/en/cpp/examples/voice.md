---
title: Voice Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Voice Example

Playback, capture, volume, wake words and three channels through `robot.voice()`. Voice Operations have empty feedback — watch the channels for progress.

> This page pairs with the [Python example](../../python/reference/voice.md). The full API table is in [Voice Example](../reference/voice.md).

## Play an audio file

```cpp
auto op = robot.voice().play_audio("file:///opt/media/prompt.wav");
auto snapshot = op.get();
```

## Capture speech

```cpp
auto op = robot.voice().listen("session-1", /*wake_cue=*/true, /*max_seconds=*/10.0);
// take audio from the capture channel
auto snapshot = op.get();
if (snapshot.is_terminal() && snapshot.result) {
    // result is voice::CaptureSummary
}
```

## Volume, mute and wake word

```cpp
robot.voice().set_volume(0.7);
robot.voice().set_mute(false);
robot.voice().set_wakeword_enabled(true);
auto wake = robot.voice().configure_wakeword("hello robot", 1000);
```

## Streaming playback

```cpp
const auto accepted = robot.voice().begin_playback("pcm-1", 16000, 1);
std::vector<std::uint8_t> chunk;      // your PCM data
robot.voice().write_audio("pcm-1", 0, /*final=*/true, chunk);
```

## See also

- [Voice](../reference/voice.md)
- [VoiceAiui](../reference/skills/voice_aiui.md): transcription, intent and semantic speech on top
