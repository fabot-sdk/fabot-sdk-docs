---
title: 技能概览
status: draft
description: C++ SDK 的技能入口：robot.skills() 返回两个技能 proxy，各自继承对应能力 proxy 并额外提供类型化配置读写。
owner: fabot-core
updated: 2026-12-09
---

# 技能概览

技能是跨多个能力组合出的高层语义单元。在 C++ 里，每个技能是一个继承自对应能力 proxy 的类（见 `<fabot/skills.hpp>`），因此既有能力侧的方法，也有自己的配置读写。

| 技能 | 访问器 | 配置类型 | 页面 |
|------|--------|----------|------|
| `camera_sync` | `robot.skills().camera_sync()` | `fabot::skills::camera_sync::CameraSyncConfig` | [多相机同步 CameraSync](./camera_sync.md) |
| `voice_aiui` | `robot.skills().voice_aiui()` | `fabot::skills::voice_aiui::VoiceAiuiConfig` | [语音语义 VoiceAiui](./voice_aiui.md) |

## 统一形态

两个技能都提供：

| 方法 | 说明 |
|------|------|
| `get_config()` | 读当前类型化配置 |
| `set_config(cfg)` | 整份写回配置 |
| 能力侧方法 | 继承自对应能力 proxy，直接在返回值上调 |
| 公共骨架 | `health()` / `get_lifecycle()` / `get_faults()` / `self_check()` / `get_slot_status()` / `ping()` |

```cpp
auto& sync = robot.skills().camera_sync();
const auto config = sync.get_config();
```

:::note C++ 返回线协议类型
Python 的产品层会把 skill 的 `client_projection` 水合成友好结构；C++ 直接返回线协议类型（例如 `SyncedFrameSetWire`）。字段名以生成头为准。
:::

## 相关

- [技能、服务与类型化配置](../../index.md)：策略、服务、运行环境与类型化配置
- [技能与扩展](../../usage/configuration/skills.md)：技能的概念说明
