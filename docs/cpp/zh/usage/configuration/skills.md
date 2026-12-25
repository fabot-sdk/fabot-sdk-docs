---
title: 技能与扩展
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 技能与扩展

`robot.skills()` 暴露六个技能，每个都是继承对应能力 proxy 的类，外加类型化配置。

> 本页与 [Python 文档同名页](../../../python/usage/configuration/skills.md) 逐路径对应，内容是 C++ SDK 的写法。

## 可用技能

| 技能 | 访问器 | 能力 |
|------|--------|------|
| `camera_sync` | `robot.skills().camera_sync()` | 多相机按时间戳配对 |
| `frame_align` | `robot.skills().frame_align()` | 按视图把多路传感器对齐到同一时刻 |
| `dataset_record` | `robot.skills().dataset_record()` | 按帧对齐视图录制数据集，只读传感器 |
| `joystick_teleop` | `robot.skills().joystick_teleop()` | 手柄预览与接管 |
| `vr_teleop` | `robot.skills().vr_teleop()` | VR 预览与接管 |
| `voice_aiui` | `robot.skills().voice_aiui()` | 转写、意图与语义播报 |

## 形态

```cpp
auto& sync = robot.skills().camera_sync();

const auto groups = sync.get_sync_groups();
const auto config = sync.get_config();
sync.set_config(config);
```

技能既然继承能力 proxy，能力侧方法可以直接调——例如 `camera_sync` 的 `capture_synced`、`frame_align` 的 `capture`、`voice_aiui` 的 `speak`。

帧对齐的入口是 `robot.skills().frame_align()`。一次抓取用 `capture`，返回 `AlignedBundleWire`；同一台机器上要连续读共享内存，用 `robot.align()` 得到的 `AlignSession`，它不是技能代理。配置类型是 `fabot::skills::frame_align::FrameAlignConfig`。签名与会话方法见 [帧对齐 FrameAlign](../../reference/skills/frame_align.md)。

数据集录制入口是 `robot.skills().dataset_record()`。开会话用 `open_session`。录制只读传感器，不发运动指令。见 [数据集录制 DatasetRecord](../../reference/skills/dataset_record.md)。

手柄遥操入口是 `robot.skills().joystick_teleop()`。先读 `get_capabilities` 与 `status`。`start` 打开预览会话；真机跟随默认关闭。见 [手柄遥操 JoystickTeleop](../../reference/skills/joystick_teleop.md)。

VR 遥操入口是 `robot.skills().vr_teleop()`。`open_session` 必须在请求里填写 `protocol_major`。默认只开预览。机载 PICO 预览需要平台服务 `xrt`。见 [VR 遥操 VrTeleop](../../reference/skills/vr_teleop.md)。

## 启用与配置

技能的启用开关在类型化配置里：

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("camera_sync", false);
robot.typed_configuration().apply(config);
```

`false` 总会写入；未知 id 拒绝。

## 与 Python 的差异

Python 会把 skill 的结果水合成友好结构；C++ 直接返回线协议类型（如 `SyncedFrameSetWire`、`AlignedBundleWire`），字段以生成头为准。

## 相关

- [技能概览](../../reference/skills/index.md)
- [多相机同步 CameraSync](../../reference/skills/camera_sync.md)
- [帧对齐 FrameAlign](../../reference/skills/frame_align.md)
- [数据集录制 DatasetRecord](../../reference/skills/dataset_record.md)
- [手柄遥操 JoystickTeleop](../../reference/skills/joystick_teleop.md)
- [VR 遥操 VrTeleop](../../reference/skills/vr_teleop.md)
- [语音语义 VoiceAiui](../../reference/skills/voice_aiui.md)


