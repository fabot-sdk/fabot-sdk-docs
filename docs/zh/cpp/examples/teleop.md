---
title: 遥操作示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 遥操作示例

手柄遥操作会话的建立与停止，入口是 `robot.teleop()`。

> 本页与 [Python 示例](../../python/reference/teleop.md) 逐项对应。接口全表见 [遥操作示例](../reference/teleop.md)。

## 启动会话

```cpp
auto op = robot.teleop().start_joystick_control();
// 会话在 Operation 运行期间有效
```

`start_joystick_control` 返回 Operation：会话一旦建立就会持续运行，直到你停止或取消它。

## 主动停止

```cpp
const auto outcome = robot.teleop().stop_joystick_control();
if (!outcome.success) {
    std::cerr << outcome.status_message << '\n';
}
```

## 取消会话

```cpp
auto snapshot = op.cancel();
if (snapshot.state == fabot::client::codegen::OperationState::Canceled) {
    // 会话已取消
}
```

:::note 产品可能未部署 joy
`teleop` 走到启动那一步可能报「服务未部署」，取决于机型与发布配置。这是部署问题，不是 SDK 用法问题。
:::

## 相关

- [遥操作 Teleop](../reference/teleop.md)
- [命令与长时操作](../usage/basics/commands-operations.md)：Operation 生命周期
