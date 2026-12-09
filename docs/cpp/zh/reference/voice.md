---
title: 语音 Voice
status: draft
description: C++ 语音接口：播放、采集、唤醒词、音量与三路通道。
owner: fabot-core
updated: 2026-12-09
---

# 语音 Voice

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/voice.md) 结构对应。

麦克风采集、扬声器播放、音量与唤醒词。这是三个模块里唯一有 Operation 与 Channel 的。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_status` | Command | 1000 ms | `VoiceStatusApplied` |
| `set_volume` | Command | 3000 ms | 音量 |
| `set_mute` | Command | 1000 ms | 静音 |
| `set_wakeword_enabled` | Command | 1000 ms | 唤醒词开关 |
| `stop` | Command | 1000 ms | 停止当前播放 / 采集 |
| `stop_capture` | Command | 3000 ms | 停止指定会话的采集 |
| `begin_playback` | Command | 3000 ms | 打开播放会话 |
| `write_audio` | Command | 3000 ms | 向会话写入音频块 |
| `listen` | Operation | — | 开始一次监听采集 |
| `play_audio` | Operation | — | 播放一个音频 URI |
| `configure_wakeword` | Operation | — | 设置唤醒词短语与阈值 |
| `wake` | Channel | — | 唤醒事件流 |
| `capture` | Channel | — | 采集音频流 |
| `playback` | Channel | — | 播放状态流 |
| `get_state` | Command | 1000 ms | `get_status` 的别名 |

Operation 类：`ListenOperation`、`PlayAudioOperation`、`ConfigureWakewordOperation`。

Channel 类：`WakeChannel`、`CaptureChannel`、`PlaybackChannel`。

### Voice 的 Operation 反馈是空的

与其它模块不同，Voice 的三个 Operation 的 `feedback` 是 `types::Empty`，结果类型各不相同：

| Operation | `result` 类型 |
|-----------|--------------|
| `ListenOperation` | `fabot::voice::CaptureSummary` |
| `PlayAudioOperation` | `fabot::types::Outcome` |
| `ConfigureWakewordOperation` | `fabot::voice::WakewordApplied` |

进度要看通道（`capture` / `playback`），别指望 `feedback`。

### 采集与流式播放

```cpp
auto op = robot.voice().listen("session-1", /*wake_cue=*/true, /*max_seconds=*/30.0);
// 用 capture 通道取音频；结束后从 op.get().result 读 CaptureSummary
```

流式播放则是命令组合：`begin_playback(session_id, sample_rate, channels)` 开一个会话来，再用 `write_audio(session_id, sequence, final, data)` 逐块写，最后一块把 `final` 置 true。适合音频不是文件、而是实时产生的场景。

### 唤醒词

- `set_wakeword_enabled(bool)`：开关唤醒检测；
- `configure_wakeword(keyword, threshold)`：设置短语与阈值，返回 Operation。

阈值量纲由固件定义，先用默认值再微调。

## 相关

- [C++ API 参考总览](./index.md)
