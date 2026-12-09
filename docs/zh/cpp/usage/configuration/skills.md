---
title: 技能与扩展
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 技能与扩展

`robot.skills()` 暴露两个技能，每个都是继承对应能力 proxy 的类，外加类型化配置。

> 本页与 [Python 文档同名页](../../../python/usage/configuration/skills.md) 逐路径对应，内容是 C++ SDK 的写法。

## 可用技能

| 技能 | 访问器 | 能力 |
|------|--------|------|
| `camera_sync` | `robot.skills().camera_sync()` | 多相机按时间戳配对 |
| `voice_aiui` | `robot.skills().voice_aiui()` | 转写、意图与语义播报 |

## 形态

```cpp
auto& sync = robot.skills().camera_sync();

const auto groups = sync.get_sync_groups();
const auto config = sync.get_config();
sync.set_config(config);
```

技能既然继承能力 proxy，能力侧方法可以直接调——例如 `camera_sync` 的 `capture_synced`、`voice_aiui` 的 `speak`。

## 启用与配置

技能的启用开关在类型化配置里：

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("camera_sync", false);
robot.typed_configuration().apply(config);
```

`false` 总会写入；未知 id 拒绝。

## 与 Python 的差异

Python 会把 skill 的 `client_projection` 水合成友好结构；C++ 直接返回线协议类型（如 `SyncedFrameSetWire`），字段以生成头为准。

## 相关

- [技能概览](../../reference/skills/index.md)
- [多相机同步 CameraSync](../../reference/skills/camera_sync.md)
- [语音语义 VoiceAiui](../../reference/skills/voice_aiui.md)

## 相关


