---
title: VoiceAiui
status: draft
description: The C++ VoiceAiui skill — transcription, intent recognition and semantic speech on top of the voice hardware capability, with speaker, rate and auto-answer settings.
owner: fabot-core
updated: 2026-12-09
---

# VoiceAiui

Adds transcription, intent recognition and semantic speech on top of the `voice` hardware capability. The entry is `robot.skills().voice_aiui()`, whose type derives from `fabot::fabot_voice_aiui::FabotVoiceAiuiProxy`.

Headers: `<fabot/skills.hpp>`, `<fabot/capabilities/fabot_voice_aiui/fabot_voice_aiui_proxy.hpp>`.

## Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_status` | Command | 1000 ms | Current status |
| `get_settings` | Command | 1000 ms | Current settings |
| `set_speaker` | Command | 1000 ms | Set the speaker |
| `list_speakers` | Command | 3000 ms | List available speakers |
| `set_speaking_rate` | Command | 1000 ms | Set the speaking rate |
| `set_auto_answer` | Command | 1000 ms | Auto-answer toggle |
| `set_play_intent_audio` | Command | 1000 ms | Intent-audio playback toggle |
| `stop` | Command | 1000 ms | Stop current speech |
| `speak` | Operation | — | Speak a text, `SpeakOperation` |
| `transcript` | Channel | — | Transcript stream |
| `intent` | Channel | — | Intent stream |
| `get_config` / `set_config` | Command | — | Typed config read/write |

## Speaking

```cpp
auto& aiui = robot.skills().voice_aiui();

const auto speakers = aiui.list_speakers();
if (!speakers.speakers.empty()) {
    aiui.set_speaker(speakers.speakers.front().id);
}
aiui.set_speaking_rate(1.0f);

auto op = aiui.speak("Arrived at the target pose");
auto snapshot = op.get();
```

`speak` takes the text and an optional speaker id and returns a long-running Operation; read progress and results as described in [Commands and Long-Running Operations](../../usage/basics/commands-operations.md).

## Subscribing to transcripts and intents

```cpp
auto channel = aiui.transcript();
auto sub = channel.on_frame([&](fabot::voice_aiui::TranscriptChannelEvent event) {
    if (auto* frame = std::get_if<fabot::voice_aiui::TranscriptChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## See also

- [Skills Overview](./index.md)
- [Voice](../voice.md): the underlying hardware capability
- [VoiceAiui (Python)](../../../python/reference/skills/voice_aiui.md): the same capability in the Python reference
