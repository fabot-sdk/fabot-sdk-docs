---
title: 遥操作 Teleop
status: draft
description: C++ 遥操作接口：手柄会话的启动与停止。
owner: fabot-core
updated: 2026-12-09
---

# 遥操作 Teleop

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/teleop.md) 结构对应。

手柄遥操作会话的建立与停止。没有属性读写，也没有通道。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `start_joystick_control` | Operation | — | 启动手柄遥操作会话 |
| `stop_joystick_control` | Command | 10000 ms | 停止会话，返回 `Outcome` |

Operation 类：`StartJoystickControlOperation`。

:::note 产品当前不打 joy
`teleop` 走到启动那一步可能报「服务未部署」，取决于机型与发布配置。这是现场配置问题，不是 SDK 用法问题。
:::

## 相关

- [C++ API 参考总览](./index.md)
