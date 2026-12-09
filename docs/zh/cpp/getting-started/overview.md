---
title: 概述与架构
status: draft
description: C++ SDK 在系统中的位置、能力与槽位、两层 API、错误模型与线程约束。
owner: fabot-core
updated: 2026-12-09
---

# 概述与架构

> 本页与 [Python 概述与架构](../../python/getting-started/overview.md) 逐路径对应，内容是 C++ SDK 的写法。

C++ SDK 嵌入你的应用进程，通过 Zenoh native + FlatBuffers 与机器人上的控制面通信。它与 Python SDK 共用同一套线协议、同一套槽位模型与同一套诊断码。

## SDK 在系统中的位置

```mermaid
flowchart LR
    App["应用进程<br/>(fabot::Robot)"] <-->|"Zenoh + FlatBuffers<br/>控制面 7557"| Manager["机器人端控制面"]
    Manager --> Cap["Capability"]
    Manager --> Svc["Service"]
    Manager --> Skill["Skill"]
    Manager -.->|"共享内存坐标树"| App
```

能力（Capability）是机器人上的领域功能单元，装在槽位（Slot）上；SDK 为每个槽位提供强类型 proxy。技能（Skill）是在多个能力之上组合出的高层单元，经 `robot.skills()` 访问。平台服务（Service）是机器人侧的常驻进程，SDK 只做生命周期与配置。

## 能力、槽位与 Proxy

16 个能力模块，24 个槽位。槽位是**方法**不是属性：

```cpp
if (robot.has_adapter("left_arm")) {
    const auto state = robot.left_arm().get_joint();
}
```

| 模块 | 访问器 |
|------|--------|
| 躯干 | `robot.body()` |
| 机械臂 | `robot.left_arm()` / `robot.right_arm()` |
| 双臂 | `robot.arms()` |
| 灵巧手 | `robot.left_hand()` / `robot.right_hand()` |
| 夹爪 | `robot.left_gripper()` / `robot.right_gripper()` |
| 头部 | `robot.head()` |
| 底盘 | `robot.chassis()` |
| 运动 | `robot.motion()` |
| 电源 | `robot.power_1()` / `robot.power_2()` |
| IO | `robot.io()` |
| 相机 | `robot.head_camera()` 等五路 |
| 面屏 | `robot.screen()` |
| 灯效 | `robot.light()` |
| 语音 | `robot.voice()` |
| 遥操作 | `robot.teleop()` |
| 升降柱 | `robot.lift()` |

完整清单与公共骨架见 [C++ API 参考总览](../index.md)。

## 两层 API

| 层 | API | 说明 |
|----|-----|------|
| 产品层 | `fabot::Robot` 与槽位 Proxy | 同步、强类型，**日常用这一层** |
| 传输层 | `fabot::client::SystemClient` / `SlotHandle` | 返回 `Future<Result<T>>`，拿诊断码用它 |

## 错误模型

产品层失败抛 `std::runtime_error`（只带 message）；传输层返回 `Result<T>`（带完整 `code` / `category`）。详见 [错误处理](../usage/diagnostics/errors.md)。

## 线程约束

事件与通道回调跑在客户端 I/O 线程上，在那里调任何同步 API 都会抛 `std::logic_error`。见 [命令与长时操作](../usage/basics/commands-operations.md)。

## 与 Python 的关系

两套 SDK 同源同版本，机制相同，差别集中在调用形态。逐项对照见 [从 Python 迁移](../usage/testing/migration.md)。

## 相关

- [C++ API 参考总览](../index.md)
- [第一个 C++ 程序](./quickstart.md)
- [从 Python 迁移](../usage/testing/migration.md)
