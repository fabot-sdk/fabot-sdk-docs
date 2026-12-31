---
title: 技能与扩展
status: draft
owner: fabot-core
updated: 2026-12-31
---

# 技能与扩展

除了 15 个能力模块，SDK 还提供**技能（Skill）**：跨多个能力槽位、在 SDK 侧组合出更高层语义的封装。技能通过 `robot.skills` 访问，形态与能力 Proxy 一致（有 `slot_id` / `handle` / `events` / `health()` / `lifecycle()` / `faults()` / `ping()` 与配置读写），但操作的是机器人上的技能单元，而不是单个能力槽位。

| 技能 | 入口 | 说明 |
|------|------|------|
| 帧对齐 | `robot.skills.frame_align` | 自动对齐本机数据流 |
| 数据集录制 | `robot.skills.dataset_record` | 按 `sources_json` 选择录制流 |
| 手柄遥操 | `robot.skills.joystick_teleop` | 手柄启停与状态 |
| VR 遥操 | `robot.skills.vr_teleop` | VR 预览与跟随 |
| 语音语义 | `robot.skills.voice_aiui` | 转写、意图识别与语义播报，建立在 `voice` 硬件能力之上 |

## 可用性判断

技能是否部署、是否启用由机器人配置决定。先查 `is_available`（只读属性）再调用，未部署时访问其余方法会失败：

```python
from fabot import Robot

with Robot.connect("127.0.0.1", 7557) as robot:
    if robot.skills.frame_align.is_available:
        print(robot.skills.frame_align.list_sources())
```

`is_available` 的判断依据是：配置里该技能槽位已启用且绑定了 adapter；查不到配置时退回检查句柄是否有效。

## 语音语义（voice_aiui）

在 `voice` 硬件能力之上提供转写、意图识别与语义播报。硬件侧的采集与播放仍在 [语音 Voice](../../reference/voice.md)，本技能负责语义处理。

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

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `text` | `str` | （必填） | 要播报的文本 |
| `speaker_id` | `str` | `""` | 发音人 id；空串用当前设置的发音人 |
| `speaking_rate` | `float` | （必填） | 语速倍率 |
| `enabled` | `bool` | （必填） | 自动应答 / 意图音频开关 |

| 成员 | 说明 |
|------|------|
| `speak(...)` | 语义播报，返回可轮询、可取消的 `SpeakOperation` |
| `transcript()` | 转写结果通道，payload 为 `TranscriptEvent` |
| `intent()` | 意图识别通道，payload 为 `IntentEvent` |
| `stop()` | 打断当前播报 |
| `list_speakers()` / `set_speaker()` | 发音人清单与选择 |
| `set_speaking_rate()` | 语速 |
| `set_auto_answer()` / `set_play_intent_audio()` / `get_settings()` | 自动应答、意图音频开关与设置读取 |
| `get_status()` | 技能状态快照（`Speaker` / `SpeakerInfo` 等） |

```python
aiui = robot.skills.voice_aiui
if aiui.is_available:
    for event in aiui.intent().frames(poll_timeout_ms=200, timeout_ms=10000):
        print(event.payload.intent_id, event.payload.transcript)
        break
    aiui.speak("好的，正在前往充电桩。").wait(timeout=10.0)
```

:::note 与硬件能力的边界
`robot.voice` 管麦克风与扬声器本身（音量、静音、唤醒词、原始音频流）；`robot.skills.voice_aiui` 管语义（转写、意图、合成播报）。两者可以同时使用：例如用 `voice.capture()` 自己处理音频，或用技能的高层接口。
:::

## 帧对齐（frame_align）

用 [FrameAlign](../../reference/skills/frame_align.md) 的 `capture` 获取 `AlignedBundle`，用 `bundles` 持续订阅。仅查缓存时关闭 `wait_for_fresh`。

通过 `alignment.fps` 设置统一帧率，默认 30。

## 数据集录制（dataset_record）

[数据集录制](../../reference/skills/dataset_record.md) 直接调用 `start_episode` 指定数据集，用返回的段 ID 停录，无需先打开会话。

## 手柄遥操（joystick_teleop）

[手柄技能](../../reference/skills/joystick_teleop.md) 用 `status()` 读取状态，`start()` 和 `stop()` 均为同步命令。配置 `joystick.joy_device` 可指定设备。

## VR 遥操（vr_teleop）

[VR 技能](../../reference/skills/vr_teleop.md) 需要 XRT。用 `protocol_major=3` 打开预览，`execution_path` 默认为 `PREVIEW`。

## 自定义技能的接入

技能在机器人侧是一个独立单元，配置与能力 adapter 一样通过配置域读写。应用侧要识别一个技能，需要机器人端的部署与配置；SDK 只暴露已生成的技能入口（当前为 `frame_align`、`dataset_record`、`joystick_teleop`、`vr_teleop` 与 `voice_aiui`）。接入新技能见 [配置管理](./configuration.md) 的配置域说明。

## 相关

- 技能接口参考（方法签名、类型与状态字段）：[技能概览](../../index.md)
- 能力配置域的读写：[配置管理](./configuration.md)
- 平台服务（进程级）的管理：[平台服务管理](./services.md)
- 相机硬件能力与流：[相机 Camera](../../reference/camera.md)
- 语音硬件能力与流：[语音 Voice](../../reference/voice.md)
