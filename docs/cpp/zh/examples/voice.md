---
title: 语音示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 语音示例

播放、采集、音量、唤醒词与三路通道，入口是 `robot.voice()`。语音的 Operation 反馈是空的，进度看通道。

> 本页与 [Python 示例](../../python/reference/voice.md) 逐项对应。接口全表见 [语音示例](../reference/voice.md)。

## 播放音频

```cpp
auto op = robot.voice().play_audio("file:///opt/media/prompt.wav");
auto snapshot = op.get();
```

## 采集一段语音

```cpp
auto op = robot.voice().listen("session-1", /*wake_cue=*/true, /*max_seconds=*/10.0);
// 音频从 capture 通道取
auto snapshot = op.get();
if (snapshot.is_terminal() && snapshot.result) {
    // result 是 voice::CaptureSummary
}
```

## 音量、静音与唤醒词

```cpp
robot.voice().set_volume(0.7);
robot.voice().set_mute(false);
robot.voice().set_wakeword_enabled(true);
auto wake = robot.voice().configure_wakeword("你好机器人", 1000);
```

## 流式播放

```cpp
const auto accepted = robot.voice().begin_playback("pcm-1", 16000, 1);
std::vector<std::uint8_t> chunk;      // 你的 PCM 数据
robot.voice().write_audio("pcm-1", 0, /*final=*/true, chunk);
```

## 相关

- [语音 Voice](../reference/voice.md)
- [语音语义 VoiceAiui](../reference/skills/voice_aiui.md)：在其上做转写与播报

## 相关

- [语音 Voice](../reference/voice.md)
- [语音语义 VoiceAiui](../reference/skills/voice_aiui.md)：转写、意图与语义播报
