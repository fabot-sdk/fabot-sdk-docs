---
title: C++ API 参考总览
status: draft
description: fabot C++ SDK（fabot::Robot）的 API 参考总览：24 个槽位代理、16 个能力模块、技能 / 策略 / 服务 / 运行环境入口、类型化配置与 Mock，以及每个 Proxy 共有的骨架方法。
owner: fabot-core
updated: 2026-12-09
---

# C++ API 参考总览

本参考区覆盖 C++ SDK 的全部公开接口。入口与 Python 对应：

| 入口 | 形态 | 数量 | 访问方式 |
|------|------|------|----------|
| 能力 Capability | 机器人上的领域功能单元，装在槽位上 | 16 个模块 / 24 个槽位 | `robot.<slot>()` |
| 技能 Skill | 跨多个能力组合出的高层语义单元 | 2 个 | `robot.skills().<name>()` |
| 策略 Strategy | 机器人侧的可切换行为策略 | 1 个 | `robot.strategies().<name>()` |
| 平台服务 Service | 机器人上的常驻进程，开放启停与配置 | 4 个 | `robot.services().<name>()` |
| 运行环境 Environment | 只读写配置的运行环境域 | 1 个 | `robot.environments().<name>()` |

外加不占槽位的整机入口 `fabot::Robot`（连接、状态、急停、日志、指标、事件、坐标系、配置），以及类型化配置 `RobotConfig` / `SlotBinding`。

:::note 与 Python 的关系
两套 SDK 同源同版本，类型名与方法名大体一致。C++ 特有的取舍（`Result` / `Future`、运动接口只收 request 对象、坐标系缺口等）集中在 [与 Python 的差异](../usage/testing/migration.md)，读这段之前建议先看那一页。
:::

## 按需求找页面

| 你要做的事 | 去看 |
|------------|------|
| 建连接、设超时、等槽位就绪 | [Robot 门面](./robot.md) |
| 理解 `Result` / `Future`、错误模型、Operation 与 Channel | [核心类型](../usage/basics/commands-operations.md) |
| 查枚举维度与状态 / 日志 / 指标 / 自检结构体字段 | [核心类型与枚举](./types.md) |
| 做坐标变换、读写帧 | [坐标系](./frames.md) |
| 没有硬件时跑通完整流程 | [Mock](../examples/mock.md) |
| 查某能力有哪些方法、默认超时、通道 | 下方模块页 |
| 配置槽位绑定、技能 / 服务开关 | [技能、服务与类型化配置](../usage/configuration/services.md) |
| 从 Python 代码迁移过来 | [与 Python 的差异](../usage/testing/migration.md) |

## 能力模块清单

能力经 `Robot` 的槽位访问器取得，每个访问器返回对应 Proxy 的引用。同一能力可装在多个槽位上（左右臂、双电源、五路相机），各槽位是同一套 API 的独立实例。

### 运动与执行

| 模块 | 槽位访问器 | 能力 id | 参考页 |
|------|-----------|---------|--------|
| 机械臂 Arm | `robot.left_arm()` / `robot.right_arm()` | `arm` | [上肢](./arm.md) |
| 双臂 Arms | `robot.arms()` | `arms` | [上肢](./arm.md) |
| 躯干 Body | `robot.body()` | `body` | [上肢](./arm.md) |
| 头部 Head | `robot.head()` | `head` | [上肢](./arm.md) |
| 运动 Motion | `robot.motion()` | `motion` | [下肢与整机](./motion.md) |
| 底盘 Chassis | `robot.chassis()` | `chassis` | [下肢与整机](./motion.md) |
| 升降柱 Lift | `robot.lift()` | `lift` | [下肢与整机](./motion.md) |
| 遥操作 Teleop | `robot.teleop()` | `teleop` | [下肢与整机](./motion.md) |
| 夹爪 Gripper | `robot.left_gripper()` / `robot.right_gripper()` | `gripper` | [末端执行器](./gripper.md) |
| 灵巧手 Hand | `robot.left_hand()` / `robot.right_hand()` | `hand` | [末端执行器](./gripper.md) |

### 感知

| 模块 | 槽位访问器 | 能力 id | 参考页 |
|------|-----------|---------|--------|
| 相机 Camera | `robot.head_camera()` / `robot.chest_camera()` / `robot.waist_camera()` / `robot.left_wrist_camera()` / `robot.right_wrist_camera()` | `camera` | [视觉](./camera.md) |

### 人机交互与硬件

| 模块 | 槽位访问器 | 能力 id | 参考页 |
|------|-----------|---------|--------|
| 语音 Voice | `robot.voice()` | `voice` | [交互](./screen.md) |
| 面屏 Screen | `robot.screen()` | `screen` | [交互](./screen.md) |
| 灯效 Light | `robot.light()` | `light` | [交互](./screen.md) |
| 电源 Power | `robot.power_1()` / `robot.power_2()` | `power` | [IO 与电源](./io.md) |
| IO | `robot.io()` | `io` | [IO 与电源](./io.md) |

## 统一的 Proxy 骨架

每个能力 Proxy 都带一组公共成员，能力页不再逐条重复：

| 成员 | 说明 |
|------|------|
| `handle()` | 返回底层 `fabot::client::SlotHandle` 的常量引用 |
| `events()` | 该槽位的事件入口，返回 `<Cap>Events` 值 |
| `health()` | 聚合生命周期、健康与驻留故障数的 `SlotHealth`（`is_usable` 判断可用性） |
| `get_lifecycle()` | `CapabilityLifecycleSnapshot`：生命周期、健康、PBIT 是否完成 |
| `get_slot_status()` | 该实例的状态袋 `StatusBag` |
| `get_faults()` | 模块专属的语义故障袋 |
| `self_check()` | 对该槽触发一次 IBIT，返回 `SelfCheckReport` |
| `get_config()` / `set_config()` | 该槽位已配置域的 JSON 文档映射 |
| `ping()` | 探测运行库往返时延，返回 `PingReport` |

这些方法都接收可选的 `fabot::client::CallOptions`（`self_check` / `ping` 例外，见各自签名），超时字段为 0 时回退到客户端缺省值，见 [核心类型](../usage/basics/commands-operations.md)。

## 模块页怎么读

能力、技能与平台服务的参考页现在都按同一套骨架组织：

1. **页首卡片**：能力 id、槽位、能力域、版本、资源锁、头文件路径，以及 Command / Operation / Channel / 状态袋计数。
2. **核心概念与工作模型**：分层、单位、前置条件与边界，并配一张流程图。
3. **快速上手**：只调用真实方法，并检查返回结果。
4. **API 速查索引**：带页内锚点的名称、类型徽章、默认超时、资源锁与一句话说明。
5. **代理属性**（可选）：只读身份或坐标系属性；没有则整节省略。
6. **方法**：不超过 10 个时用扁平的 `###` 标题；超过 10 个时先按功能分组，具体方法用 `####`。签名块是权威来源。Command 同时给出便捷重载与 request 结构体重载；Operation 只接收 request 对象。超时参数类型是 `std::chrono::milliseconds`。
7. **数据通道**：用 `on_frame` 读帧。
8. **事件**：模块专属事件，以及公共的 `fault_changed`、`lifecycle_changed` 与通配 `subscribe`。
9. **数据类型与枚举**：本模块类型只在这里定义一次，方法节用锚点回指，不重复贴字段表。
10. **状态、故障与资源并发**，最后是 **相关**。这里写明有没有状态袋、资源名与策略（`queue` / `reject`），以及典型故障。

公共 Proxy 成员收在折叠面板里，不在各方法下重复。Operation 句柄使用 `on_event` / `get` / `cancel`。字段名以生成头里的成员为准，文档用下划线写法。

## 文档对应的 SDK 基线

本站对应 **fabot-sdk 1.2.0-dev.16**。页面描述与已安装的包不一致时以已安装的头文件为准：`Robot::sdk_version()` 与 `<fabot/version.hpp>` 里的 `FABOT_SDK_VERSION` 给出实际版本。

新增或调整接口后，可运行 `npm run check:api:cpp` 校验文档里出现的每个标题名在对应生成头中确实存在。
