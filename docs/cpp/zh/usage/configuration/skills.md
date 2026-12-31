---
title: 技能与扩展
status: draft
owner: fabot-core
updated: 2026-12-31
---

# 技能与扩展

`robot.skills()` 暴露五个技能，每个都是继承对应能力 proxy 的类，外加类型化配置。

> 本页与 [Python 文档同名页](../../../python/usage/configuration/skills.md) 逐路径对应，内容是 C++ SDK 的写法。

## 可用技能

| 技能 | 访问器 | 能力 |
|------|--------|------|
| `frame_align` | `robot.skills().frame_align()` | 自动对齐本机数据流 |
| `dataset_record` | `robot.skills().dataset_record()` | 按 `sources_json` 选择录制流 |
| `joystick_teleop` | `robot.skills().joystick_teleop()` | 手柄启停与状态 |
| `vr_teleop` | `robot.skills().vr_teleop()` | VR 预览与跟随 |
| `voice_aiui` | `robot.skills().voice_aiui()` | 转写、意图与语义播报 |

## 形态

```cpp
auto& sync = robot.skills().frame_align();

const auto groups = sync.list_sources();
const auto config = sync.get_config();
sync.set_config(config);
```


用 [FrameAlign](../../reference/skills/frame_align.md) 的 `capture` 获取 `AlignedBundle`，用 `bundles` 持续订阅。仅查缓存时关闭 `wait_for_fresh`。

[数据集录制](../../reference/skills/dataset_record.md) 直接调用 `start_episode` 指定数据集，用返回的段 ID 停录，无需先打开会话。

[手柄技能](../../reference/skills/joystick_teleop.md) 用 `status()` 读取状态，`start()` 和 `stop()` 均为同步命令。配置 `joystick.joy_device` 可指定设备。

[VR 技能](../../reference/skills/vr_teleop.md) 需要 XRT。用 `protocol_major=3` 打开预览，`execution_path` 默认为 `PREVIEW`。

## 启用与配置

技能的启用开关在类型化配置里：

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("frame_align", false);
robot.typed_configuration().apply(config);
```

`false` 总会写入；未知 id 拒绝。

## 与 Python 的差异

用 [FrameAlign](../../reference/skills/frame_align.md) 的 `capture` 获取 `AlignedBundle`，用 `bundles` 持续订阅。仅查缓存时关闭 `wait_for_fresh`。

## 相关

- [技能概览](../../reference/skills/index.md)
- [帧对齐 FrameAlign](../../reference/skills/frame_align.md)
- [数据集录制 DatasetRecord](../../reference/skills/dataset_record.md)
- [手柄遥操 JoystickTeleop](../../reference/skills/joystick_teleop.md)
- [VR 遥操 VrTeleop](../../reference/skills/vr_teleop.md)
- [语音语义 VoiceAiui](../../reference/skills/voice_aiui.md)


