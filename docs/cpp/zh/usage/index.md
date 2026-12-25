---
title: 常规操作总览
status: draft
description: C++ SDK 的常规操作章节导览：连接、命令与长时操作、事件与通道、状态与故障、配置、Mock 与从 Python 迁移。
owner: fabot-core
updated: 2026-12-24
---

# 常规操作总览

本区讲两套 SDK 共用的机制，以及它们在 C++ 里的写法。与 [Python 常规操作](../../python/index.md) 逐路径对应。

## 章节导览

### 基础机制

| 页面 | 内容 |
|------|------|
| [连接与 Robot 入口](./basics/connection.md) | `connect` 的两种重载、`wait_ready`、连接状态、槽位访问 |
| [时间基准与坐标系约定](./basics/conventions.md) | 单位、位姿、朝向、时间戳、关节顺序 |
| [命令与长时操作](./basics/commands-operations.md) | `Result` / `Future`、Operation、Channel、线程约束 |
| [并发、线程与安全](./basics/concurrency-and-safety.md) | I/O 线程约束、伺服安全、幂等与重连 |

### 数据与状态

| 页面 | 内容 |
|------|------|
| [事件与数据通道](./data/events-channels.md) | 订阅模型、QoS、通道租约 |
| [状态、故障与生命周期](./data/status-faults.md) | `RobotState` 双轴、状态袋、故障袋 |
| [坐标系与变换](./data/frames.md) | `FrameSystem` 与 TF 类型 |

### 错误与诊断

| 页面 | 内容 |
|------|------|
| [错误处理](./diagnostics/errors.md) | `FabotError`、`ErrorCategory`、重试 |
| [文本目录](./diagnostics/catalogs.md) | C++ 无 Catalogs；替代做法 |
| [自检](./diagnostics/self-check.md) | IBIT 与自检报告 |
| [日志、指标与可观测性](./diagnostics/observability.md) | 日志、指标、冻结、观测存储 |

### 配置、技能与服务

| 页面 | 内容 |
|------|------|
| [配置管理](./configuration/configuration.md) | 无类型与类型化配置、CAS |
| [技能与扩展](./configuration/skills.md) | `robot.skills()` 的六个技能，含 [帧对齐](../reference/skills/frame_align.md)、[手柄遥操作](../reference/skills/joystick_teleop.md)、[VR 遥操作](../reference/skills/vr_teleop.md) 与 [数据集录制](../reference/skills/dataset_record.md) |
| [平台服务管理](./configuration/services.md) | `ros2`、`obs_collector`、[host](../reference/services/host.md)、[tf](../reference/services/tf.md)、[urdf](../reference/services/urdf.md)、`ocs2`、[`xrt`](../reference/services/xrt.md) 的启停与配置 |

### 测试与迁移

| 页面 | 内容 |
|------|------|
| [Mock 测试](./testing/mock.md) | `Robot::mock()` 与 `MockBackend` |
| [从 Python 迁移](./testing/migration.md) | 两套 SDK 的逐项差异 |

## 与 Python 的关系

机制本身相同：同一套线协议、同一套槽位解析、同一套诊断码。差别集中在调用形态——C++ 用 `Result` / `Future`，运动接口只收 request 对象，同步层失败抛异常而不带码。逐项对照见 [从 Python 迁移](./testing/migration.md)。
