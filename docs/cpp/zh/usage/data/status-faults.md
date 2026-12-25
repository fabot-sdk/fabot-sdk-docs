---
title: 状态、故障与生命周期
status: draft
owner: fabot-core
updated: 2026-12-16
---

# 状态、故障与生命周期

整机状态是 `mode` 与 `health` 两条独立的轴；槽位侧有状态袋、故障袋与生命周期。

> 本页与 [Python 文档同名页](../../../python/usage/data/status-faults.md) 逐路径对应，内容是 C++ SDK 的写法。

## 整机状态

```cpp
const auto status = robot.status();
// status.mode   : RobotMode   (Unknown / Idle / Running / Estopped)
// status.health : HealthState (Unknown / Normal / Degraded / Fault / Fatal)
// status.slots  : 电源、5 路相机、面屏、语音、升降柱的可空状态袋
// status.entries: 原始槽位行
std::cout << robot.info().system_version << '\n';
```

`status()` 一次带回运行态和部分槽位状态袋。运行态字段继承 `fabot::client::RobotState`，直接在返回值上；类型化袋子在 `status.slots`。两条轴互不推导：`Estopped` 的机器人可以是 `Fatal`，也可以只是 `Degraded`。

`root_causes` 在 `health != Normal` 时有内容：

```cpp
for (const auto& reason : status.root_causes) {
    std::cout << "0x" << std::hex << reason.code << " from " << reason.source << '\n';
}
```

`domains` 是按域聚合的健康，便于定位是哪一块出了问题。机器人系统版本是 `robot.info().system_version`；SDK 版本是 `fabot::Robot::sdk_version()`。

## 槽位健康

```cpp
const auto health = robot.left_arm().health();
if (health.is_usable) {
    // 生命周期 Active 且健康 Normal / Degraded
}
```

| 字段 | 说明 |
|------|------|
| `is_usable` | 生命周期 `Active` 且健康为 `Normal` / `Degraded` |
| `lifecycle` | `LifecycleState` |
| `health` | `HealthState` |
| `standing_faults` | 驻留故障数，不参与可用性判断 |

## 生命周期

```cpp
const auto snapshot = robot.left_arm().get_lifecycle();
// snapshot.lifecycle / snapshot.health / snapshot.pbit_completed
```

`LifecycleState`：`Unknown` / `Unconfigured` / `Inactive` / `Active` / `Draining` / `Failed`。

## 状态袋

```cpp
const auto bag = robot.left_arm().get_slot_status();
```

状态袋是 GET 快照，**没有订阅入口**：先 GET，再订阅事件。

## 故障袋

槽位级：`proxy.get_faults()` 返回模块专属的故障袋。
整机级：`robot.faults()` 返回按槽位聚合的 `RobotFaults`。

两个事件别混：槽位故障流是 `fabot.fault.changed`，整机聚合才是 `fabot.faults.changed`。

## 相关

- [自检](../diagnostics/self-check.md)：IBIT 与自检报告
- [核心类型与枚举](../../reference/types.md)：全部枚举取值
- [事件与数据通道](./events-channels.md)：故障事件订阅

## 相关
