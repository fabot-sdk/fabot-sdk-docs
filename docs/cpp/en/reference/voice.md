---
title: Voice
status: draft
description: C++ voice interface: playback, capture, wake word, volume and three channels.
owner: fabot-core
updated: 2026-12-09
---

# Voice

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/voice.md) of the same name.

Microphone capture, speaker playback, volume and wake words. The only one of the three with Operations and Channels.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_status` | Command | 1000 ms | `VoiceStatusApplied` |
| `set_volume` | Command | 3000 ms | Volume |
| `set_mute` | Command | 1000 ms | Mute |
| `set_wakeword_enabled` | Command | 1000 ms | Wake-word detection on/off |
| `stop` | Command | 1000 ms | Stop current playback / capture |
| `stop_capture` | Command | 3000 ms | Stop capture for a session |
| `begin_playback` | Command | 3000 ms | Open a playback session |
| `write_audio` | Command | 3000 ms | Write an audio chunk to a session |
| `listen` | Operation | — | Start a listen-capture session |
| `play_audio` | Operation | — | Play an audio URI |
| `configure_wakeword` | Operation | — | Set the wake phrase and threshold |
| `wake` | Channel | — | Wake-event stream |
| `capture` | Channel | — | Captured audio stream |
| `playback` | Channel | — | Playback state stream |
| `get_state` | Command | 1000 ms | Alias of `get_status` |

Operation classes: `ListenOperation`, `PlayAudioOperation`, `ConfigureWakewordOperation`.

Channel classes: `WakeChannel`, `CaptureChannel`, `PlaybackChannel`.

### Voice Operations have empty feedback

Unlike other modules, Voice's three Operations have `types::Empty` as `feedback`, and each has a different result type:

| Operation | `result` type |
|-----------|---------------|
| `ListenOperation` | `fabot::voice::CaptureSummary` |
| `PlayAudioOperation` | `fabot::types::Outcome` |
| `ConfigureWakewordOperation` | `fabot::voice::WakewordApplied` |

Watch the channels (`capture` / `playback`) for progress; do not expect `feedback` to carry it.

### Capture and streaming playback

```cpp
auto op = robot.voice().listen("session-1", /*wake_cue=*/true, /*max_seconds=*/30.0);
// take audio from the capture channel; read CaptureSummary from op.get().result when done
```

Streaming playback is a command sequence: open a session with `begin_playback(session_id, sample_rate, channels)`, then feed chunks with `write_audio(session_id, sequence, final, data)`, setting `final` on the last one. This suits audio produced in real time rather than read from a file.

### Wake words

- `set_wakeword_enabled(bool)`: turn detection on or off;
- `configure_wakeword(keyword, threshold)`: set the phrase and threshold, returning an Operation.

The threshold scale is defined by the firmware; start with the default and tune from there.

## See also

- [C++ API Reference Overview](./index.md)
