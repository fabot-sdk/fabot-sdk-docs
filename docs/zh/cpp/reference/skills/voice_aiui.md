---
title: 语音语义 VoiceAiui
status: draft
description: C++ VoiceAiui 技能：在 voice 硬件能力之上做转写、意图识别与语义播报，含说话人、语速与自动应答配置。
owner: fabot-core
updated: 2026-12-09
---

# 语音语义 VoiceAiui

在 `voice` 硬件能力之上提供转写、意图识别与语义播报。入口是 `robot.skills().voice_aiui()`，返回类型继承 `fabot::fabot_voice_aiui::FabotVoiceAiuiProxy`。

头文件：`<fabot/skills.hpp>`、`<fabot/capabilities/fabot_voice_aiui/fabot_voice_aiui_proxy.hpp>`。

## 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_status` | Command | 1000 ms | 当前状态 |
| `get_settings` | Command | 1000 ms | 当前设置 |
| `set_speaker` | Command | 1000 ms | 设说话人 |
| `list_speakers` | Command | 3000 ms | 列出可用说话人 |
| `set_speaking_rate` | Command | 1000 ms | 设语速 |
| `set_auto_answer` | Command | 1000 ms | 自动应答开关 |
| `set_play_intent_audio` | Command | 1000 ms | 意图音频播放开关 |
| `stop` | Command | 1000 ms | 停止当前播报 |
| `speak` | Operation | — | 播报一段文本 `SpeakOperation` |
| `transcript` | Channel | — | 转写流 |
| `intent` | Channel | — | 意图流 |
| `get_config` / `set_config` | Command | — | 类型化配置读写 |

## 播报

```cpp
auto& aiui = robot.skills().voice_aiui();

const auto speakers = aiui.list_speakers();
if (!speakers.speakers.empty()) {
    aiui.set_speaker(speakers.speakers.front().id);
}
aiui.set_speaking_rate(1.0f);

auto op = aiui.speak("已到达目标位置");
auto snapshot = op.get();
```

`speak` 接受文本与可选说话人 id，返回长时 Operation；进度与结果按 [命令与长时操作](../../usage/basics/commands-operations.md) 的方式读。

## 订阅转写与意图

```cpp
auto channel = aiui.transcript();
auto sub = channel.on_frame([&](fabot::voice_aiui::TranscriptChannelEvent event) {
    if (auto* frame = std::get_if<fabot::voice_aiui::TranscriptChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## 相关

- [技能概览](./index.md)
- [语音 Voice](../voice.md)：底层硬件能力
- [语音语义（Python）](../../../python/reference/skills/voice_aiui.md)：同一能力的 Python 参考
