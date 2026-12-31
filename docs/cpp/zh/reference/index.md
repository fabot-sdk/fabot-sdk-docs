---
title: 参考总览
status: draft
description: fabot C++ SDK（fabot::Robot）的 API 参考总览：23 个槽位代理、15 个能力模块、技能 / 策略 / 服务 / 运行环境入口、类型化配置与 Mock，以及每个 Proxy 共有的骨架方法。
owner: fabot-core
updated: 2026-12-31
---

# 参考总览

本参考区覆盖 C++ SDK 的全部公开接口，分五类入口（与 Python 对应）：

| 入口 | 形态 | 公开名称 | 访问方式 |
|------|------|----------|----------|
| 能力 Capability | 机器人上的领域功能单元，装在槽位上 | 15 个模块 / 23 个槽位 | `robot.<slot>()` |
| 技能 Skill | 跨多个能力组合出的高层语义单元 | `frame_align`、`voice_aiui`、`joystick_teleop`、`vr_teleop`、`dataset_record` | `robot.skills().<name>()` |
| 策略 Strategy | 急停恢复相关配置 | `recovery_strategy` | `robot.strategies().recovery_strategy()` |
| 平台服务 Service | 机器人上的常驻进程 | `ros2`、`obs_collector`、`host`、`tf`、`urdf`、`kinematics`、`ocs2`、`xrt`、`inex`、`media`、`mediamtx`、`rmw_zenohd`、`time_sync`、`vr_video` | `robot.services().<name>()` |
| 运行环境 Environment | 只读写配置的运行环境域 | `environments.ros2` | `robot.environments().ros2()` |

外加不占槽位的整机入口 `fabot::Robot`（连接、`status()`、`info()`、急停、日志、指标、事件、`frames()`、`urdf()`、`kinematics()`）、[整机配置 Configuration](./configuration.md)（`RobotConfig` / `SlotBinding`）、[场景管理 Scenarios](./scenarios.md) 与 [监督与部署 Manager](./manager.md)。SDK 版本是静态方法 `fabot::Robot::sdk_version()`；系统版本读 `robot.info().system_version`。

:::note 与 Python 的关系
两套 SDK 同源同版本，类型名与方法名大体一致。C++ 特有的取舍（`Result` / `Future`、运动接口只收 request 对象、坐标系缺口等）集中在 [与 Python 的差异](../usage/testing/migration.md)，读这段之前建议先看那一页。
:::

## 按需求找页面

| 你要做的事 | 去看 |
|------------|------|
| 建连接、设超时、等槽位就绪 | [Robot 入口](./robot.md) |
| 理解 `Result` / `Future`、错误模型、Operation 与 Channel | [核心类型](../usage/basics/commands-operations.md) |
| 查枚举维度与状态 / 日志 / 指标 / 自检结构体字段 | [类型与枚举](./types.md) |
| 做坐标变换、读写帧 | [坐标系](./frames.md) |
| 把诊断码翻译成人话 | [诊断码参考](./error-codes.md)、[文本目录 Catalogs](./catalogs.md) |
| 把多路数据按帧对齐 | [帧对齐 FrameAlign](./skills/frame_align.md) |
| 录制数据集 | [数据集录制 DatasetRecord](./skills/dataset_record.md) |
| 手柄遥操作 | [手柄遥操 JoystickTeleop](./skills/joystick_teleop.md) |
| VR 遥操作 | [VR 遥操 VrTeleop](./skills/vr_teleop.md) |
| 语音转写、意图识别、合成播报 | [语音语义 VoiceAiui](./skills/voice_aiui.md) |
| 读写场景库、预览并应用部署 | [场景管理 Scenarios](./scenarios.md) |
| 管理业务、模块与进程 | [监督与部署](./manager.md) |
| 主机诊断、运控设置暂存与应用 | [主机服务 Host](./services/host.md) |
| 启停 ROS 2 服务、调图访问与动作 | [ROS 2 服务 Ros2](./services/ros2.md) |
| 改观测数据的配额与保留策略 | [观测采集 ObsCollector](./services/obs_collector.md) |
| 启停 XRT 服务 | [头显接收服务 Xrt](./services/xrt.md) |
| 配置 INEX 监测与查看诊断 | [INEX](./services/inex.md) |
| 申请视频流或管理媒体转发 | [Media](./services/media.md) / [MediaMTX](./services/mediamtx.md) |
| 检查时钟同步 | [TimeSync](./services/time_sync.md) |
| 配置 VR 视频或管理 ROS 2 路由 | [VR Video](./services/vr_video.md) / [RMW Zenoh](./services/rmw_zenohd.md) |
| 查询或改写坐标边、工具、标定与动态流 | [坐标服务 Tf](./services/tf.md) |
| 按需加载当前 URDF、预取网格或订阅模型变更 | [模型服务 Urdf](./services/urdf.md)、[Robot 入口 · urdf](./robot.md#urdf) |
| 正逆运动学、限位查询、碰撞检测与轨迹预演 | [运动学服务 Kinematics](./services/kinematics.md) |
| 改 ROS 2 domain id / 路由器归属 | [运行环境配置 Ros2Environment](./services/ros2_environment.md) |
| 没有硬件时跑通完整流程 | [Mock](../examples/mock.md) |
| 查某能力有哪些方法、默认超时、通道 | 下方模块页 |
| 配置槽位绑定、技能 / 服务开关与主机运控设置 | [整机配置 Configuration](./configuration.md)、[平台服务管理](../usage/configuration/services.md) |
| 从 Python 代码迁移过来 | [与 Python 的差异](../usage/testing/migration.md) |

## 能力模块清单

能力经 `Robot` 的槽位访问器取得，每个访问器返回对应 Proxy 的引用。同一能力可装在多个槽位上（左右臂、双电源、五路相机），各槽位是同一套 API 的独立实例。

### 运动与执行

| 模块 | 槽位访问器 | 能力 id | 能力域 | 覆盖内容 |
|------|-----------|---------|--------|----------|
| [运动 Motion](./motion.md) | `robot.motion()` | `motion` | `motion` | 全身运动体制、全身关节 / 位姿目标、回零与预设 |
| [底盘 Chassis](./chassis.md) | `robot.chassis()` | `chassis` | `motion` | 速度伺服、地图导航、站点导航与驻停 / 锁止 |
| [升降柱 Lift](./lift.md) | `robot.lift()` | `lift` | `motion` | 高度读写、绝对 / 相对运动、回零与伺服 |
| [机械臂 Arm](./arm.md) | `robot.left_arm()` / `robot.right_arm()` | `arm` | `motion` | 单臂关节运动、末端位姿、六维力与柔顺控制 |
| [双臂 Arms](./arms.md) | `robot.arms()` | `arms` | `motion` | 双臂耦合、导纳拖拽与同步轨迹 |
| [躯干 Body](./body.md) | `robot.body()` | `body` | `motion` | 躯干关节运动、腰部位姿与速度伺服 |
| [头部 Head](./head.md) | `robot.head()` | `head` | `motion` | 头部俯仰 / 偏航、位姿运动与约束模式 |
| [夹爪 Gripper](./gripper.md) | `robot.left_gripper()` / `robot.right_gripper()` | `gripper` | `motion` | 开合度、速度 / 力上限与伺服 |
| [灵巧手 Hand](./hand.md) | `robot.left_hand()` / `robot.right_hand()` | `hand` | `motion` | 多指开合度、关节与触觉阵列 |

旧的 `teleop` 能力槽位已删除，说明见 [遥操作 Teleop](./teleop.md)。手柄与 VR 遥操作改走 [`joystick_teleop`](./skills/joystick_teleop.md) / [`vr_teleop`](./skills/vr_teleop.md)。

### 感知

| 模块 | 槽位访问器 | 能力 id | 能力域 | 覆盖内容 |
|------|-----------|---------|--------|----------|
| [相机 Camera](./camera.md) | `robot.head_camera()` / `robot.chest_camera()` / `robot.waist_camera()` / `robot.left_wrist_camera()` / `robot.right_wrist_camera()` | `camera` | `perception` | 抓拍、标定、成像控制与 15 路数据流 |

### 人机交互与硬件

| 模块 | 槽位访问器 | 能力 id | 能力域 | 覆盖内容 |
|------|-----------|---------|--------|----------|
| [语音 Voice](./voice.md) | `robot.voice()` | `voice` | `interaction` | 麦克风采集、扬声器播放、音量与唤醒词 |
| [面屏 Screen](./screen.md) | `robot.screen()` | `screen` | `screen` | 面屏文本 / 图片 / 视频显示 |
| [灯效 Light](./light.md) | `robot.light()` | `light` | `light` | 灯带模式、颜色、亮度与动画周期 |
| [电源 Power](./power.md) | `robot.power_1()` / `robot.power_2()` | `power` | `power` | 电量、电压、电流、温度与充电状态 |
| [IO](./io.md) | `robot.io()` | `io` | `io` | GPIO 线占用、释放、电平读写与芯片枚举 |

## 技能与平台服务

这两类入口不在槽位体系里，形态与能力 Proxy 相近但不经槽位解析。各自有一页概览加每实体一章。

| 入口 | 实体 | 章节 |
|------|------|------|
| 技能 Skills | [`frame_align`](./skills/frame_align.md)（帧对齐）/ [`dataset_record`](./skills/dataset_record.md)（数据集录制）/ [`joystick_teleop`](./skills/joystick_teleop.md)（手柄遥操）/ [`vr_teleop`](./skills/vr_teleop.md)（VR 遥操）/ [`voice_aiui`](./skills/voice_aiui.md)（语音语义） | [技能概览](./skills/index.md) |
| 策略 Strategies | `recovery_strategy`（急停恢复相关配置） | [平台服务概览 · 策略](./services/index.md#策略) |
| 平台服务 Services | [`host`](./services/host.md)、[`ros2`](./services/ros2.md)、[`obs_collector`](./services/obs_collector.md)、[`ocs2`](./services/ocs2.md)、[`xrt`](./services/xrt.md)、[`inex`](./services/inex.md)、[`media`](./services/media.md)、[`mediamtx`](./services/mediamtx.md)、[`rmw_zenohd`](./services/rmw_zenohd.md)、[`time_sync`](./services/time_sync.md)、[`vr_video`](./services/vr_video.md)、[`tf`](./services/tf.md)、[`urdf`](./services/urdf.md)、[`kinematics`](./services/kinematics.md) | [平台服务概览](./services/index.md) |
| 运行环境 | `environments.ros2`（domain id / 本机隔离 / 路由器） | [运行环境配置 Ros2Environment](./services/ros2_environment.md) |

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
4. **API 速查索引**：固定五列（`入口 | 类型 | 默认超时 | 资源锁 | 说明`），带页内锚点与类型徽章。
5. **代理属性**（可选）：只读身份或坐标系属性；没有则整节省略。
6. **方法**：统一使用 `方法` 节名，Command 与 Operation 通过徽章区分；不超过 10 个时用扁平的 `###` 标题，超过 10 个时按功能分组、具体方法用 `####`。签名块是权威来源。Command 同时给出便捷重载与 request 结构体重载；Operation 只接收 request 对象。超时参数类型是 `std::chrono::milliseconds`。
7. **数据通道**：用 `on_frame` 读帧。
8. **事件**：模块专属事件，以及公共的 `fault_changed`、`lifecycle_changed` 与通配 `subscribe`。
9. **数据类型与枚举**：本模块类型只在这里定义一次，方法节用锚点回指，不重复贴字段表。
10. **状态、故障与资源并发**，最后是 **相关**。这里写明有没有状态袋、资源名与策略（`queue` / `reject`），以及典型故障。

公共 Proxy 成员收在折叠面板里，不在各方法下重复。Operation 句柄使用 `on_event` / `get` / `cancel`。字段名以生成头里的成员为准，文档用下划线写法。

## 文档对应的 SDK 基线

本站对应 **fabot-sdk 1.2.0-alpha.5**。页面描述与已安装的包不一致时以已安装的头文件为准：`Robot::sdk_version()` 与 `<fabot/version.hpp>` 里的 `FABOT_SDK_VERSION` 给出实际版本。

新增或调整接口后，可运行 `npm run check:api:cpp` 校验文档里出现的每个标题名在对应生成头中确实存在。
