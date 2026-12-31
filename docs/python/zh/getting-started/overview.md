---
title: 概述与架构
status: draft
owner: fabot-core
updated: 2026-12-31
---

# 概述与架构

fabot SDK 是面向集成开发者的客户端开发包，用于在应用侧连接、控制并监控一台 fabot 机器人。它有两种语言的产品入口：Python 的 `fabot-sdk`（wheel，import 名 `fabot`）与 C++ 的 `fabot-sdk-cpp`（归档，库 `libfabot_sdk.so`）。两者同源同版本，接口面基本对齐，差异见 [C++ 与 Python 的差异](../usage/testing/migration.md)。本页介绍 SDK 在系统中的位置、核心概念与 API 分层；安装与版本配套见 [安装与配置](../../getting-started/install/index.md)。

## SDK 在系统中的位置

SDK 嵌入你的应用进程，通过 Zenoh native + FlatBuffers 与机器人上的控制面通信。SDK 不链接 ROS（`rclcpp` / `rclpy`），可以运行在任意满足依赖的主机上（环境要求见 [环境要求](./requirements.md)）。

```mermaid
flowchart LR
    App["应用进程<br/>(SDK: Robot)"] <-->|"Zenoh + FlatBuffers<br/>控制面 7557"| Manager["机器人端控制面"]
    Manager --> Cap["Capability<br/>(能力实现)"]
    Manager --> Svc["Service<br/>(平台服务)"]
    Manager --> Skill["Skill<br/>(技能)"]
    Manager -.->|"共享内存坐标树"| App
```

能力（Capability）是机器人上的领域功能单元（底盘、机械臂、相机等），以可插拔的方式安装在槽位（Slot）上；SDK 侧为每个槽位提供强类型 Proxy。平台服务（Service）是机器人侧的常驻进程，SDK 可经 `robot.services` 做有限的生命周期与配置操作，见 [服务管理](../usage/configuration/services.md)。技能（Skill）是在多个能力之上组合出的高层语义单元，经 `robot.skills` 访问，见 [技能与扩展](../usage/configuration/skills.md)。

上图的「机器人端控制面」由机器人主机上的一套软件（**机器人系统**）提供，它一般**随机器人一起预装**，应用侧通常不需要自行部署。日常开发只需要 SDK；现场确认版本、启停服务或打开浏览器看状态时，用机器人主机上的 `fabot` 命令与 `fabot open` 本地控制台，见 [机器人系统运维与本地控制台](../../robot-system/operations.md)。需要自行安装、升级或重配机器人系统时，见 [机器人系统安装与升级](../../robot-system/install.md) 与 [机器人系统配置](../../robot-system/config.md)。

## 快速一瞥

```python
from fabot import Robot

with Robot.connect("127.0.0.1", 7557) as robot:
    robot.wait_ready()                                        # 等待已绑定且必需的槽位就绪
    print(robot.status().mode.name, robot.status().health.name)  # 运行模式与健康度
    robot.chassis.servo_twist(vx=0.2, vy=0.0, vtheta=0.0)     # 底盘速度指令
```

`Robot.connect(host, port, options=None)` 建立连接并返回 `Robot`；本机使用（SDK 与机器人控制面在同一台主机）时写成 `Robot.connect()`，省略地址由默认配置自动发现端点。也支持 `from_config` / `from_endpoint` / `from_backend` 与离线调试用的 `Robot.mock()`，详见 [连接与生命周期](../usage/basics/connection.md)。

## 能力、槽位与 Proxy

SDK 内置 15 个能力模块的类型化 Proxy，经 `Robot` 的 23 个槽位属性访问（`robot.<slot>`）。同一能力可安装在多个槽位（如左右臂），各槽位是同一套 API、彼此独立的实例。

| 模块 | 槽位属性 | 说明 |
|------|----------|------|
| 躯干 `body` | `robot.body` | 躯干关节运动、腰部位姿与速度伺服 → [body](../reference/body.md) |
| 机械臂 `arm` | `robot.left_arm` / `robot.right_arm` | 单臂关节运动、末端位姿、六维力与柔顺控制 → [arm](../reference/arm.md) |
| 双臂 `arms` | `robot.arms` | 双臂耦合、导纳拖拽与同步轨迹 → [arms](../reference/arms.md) |
| 灵巧手 `hand` | `robot.left_hand` / `robot.right_hand` | 多指开合度、关节与触觉阵列 → [hand](../reference/hand.md) |
| 夹爪 `gripper` | `robot.left_gripper` / `robot.right_gripper` | 开合度、速度 / 力上限与伺服 → [gripper](../reference/gripper.md) |
| 头部 `head` | `robot.head` | 头部俯仰 / 偏航、位姿运动与约束模式 → [head](../reference/head.md) |
| 底盘 `chassis` | `robot.chassis` | 速度伺服、地图导航、站点导航与驻停 / 锁止 → [chassis](../reference/chassis.md) |
| 运动 `motion` | `robot.motion` | 全身运动体制、全身关节 / 位姿目标、回零与预设 → [motion](../reference/motion.md) |
| 电源 `power` | `robot.power_1` / `robot.power_2` | 电量、电压、电流、温度与充电状态 → [power](../reference/power.md) |
| IO `io` | `robot.io` | GPIO 线占用、释放、电平读写与芯片枚举 → [io](../reference/io.md) |
| 相机 `camera` | `robot.head_camera` / `robot.chest_camera` / `robot.waist_camera` / `robot.left_wrist_camera` / `robot.right_wrist_camera` | 抓拍、标定、成像控制与 15 路数据流 → [camera](../reference/camera.md) |
| 面屏 `screen` | `robot.screen` | 面屏文本 / 图片 / 视频显示 → [screen](../reference/screen.md) |
| 灯效 `light` | `robot.light` | 灯带模式、颜色、亮度与动画周期 → [light](../reference/light.md) |
| 语音 `voice` | `robot.voice` | 麦克风采集、扬声器播放、音量与唤醒词 → [voice](../reference/voice.md) |
| 升降柱 `lift` | `robot.lift` | 高度读写、绝对 / 相对运动、回零与伺服 → [lift](../reference/lift.md) |

手柄与 VR 遥操作改走技能 [`joystick_teleop`](../reference/skills/joystick_teleop.md) / [`vr_teleop`](../reference/skills/vr_teleop.md)。旧能力槽位说明见 [teleop](../reference/teleop.md)。

每个能力 Proxy 还有一组公共成员：`slot_id`、`handle`、`events`、`health()`、`lifecycle()`、`faults()`、`ping()`、`has_adapter`、`as_adapter(...)` 与配置读写，见 [参考总览](../index.md)。

## 整机级入口

`Robot` 除槽位属性外，还提供一组整机级入口：

| 入口 | 说明 |
|------|------|
| `robot.estop` | 软件急停：`engage()` / `release()` / `status()` / `is_asserted`；急停后的恢复见 [故障排除](../troubleshooting.md) |
| `robot.events` | 整机事件订阅：`estop_changed` / `robot_state_changed` / `registry_changed` / `config_changed` / `service_state_changed` / `faults_changed` / `reset_pressed`（复位按钮长按），以及通配 `subscribe()` 与 `emit()`，见 [事件与数据通道](../usage/data/events-channels.md) |
| `robot.logs` | 结构化日志：实时订阅、自定义上报与冻结。历史查询用 `robot.services.obs_collector.query_logs(...)`，见 [日志、指标与可观测性](../usage/diagnostics/observability.md) |
| `robot.metrics` | 指标：订阅、SDK 自身计数快照、自定义 gauge / counter / histogram |
| `robot.frames` | 坐标系查询与变换（`lookup` / `transform` / `transform_points`），不依赖 ROS，见 [坐标系与变换](../usage/data/frames.md) |
| `robot.workload` / `robot.modules` | [业务与模块控制](../reference/manager.md#workload) |
| `robot.urdf` | `load()` 按需加载当前 URDF（`xml` / `read_asset` / `export_to`）；清单与分块读取见 [模型资源 Urdf](../reference/services/urdf.md) |
| `robot.info()` | 整机信息 `RobotInfo`：`system_version`、能力槽位、铭牌、物料、接线、模型资源摘要 |
| `robot.sdk_version` | 本机 SDK 版本（属性）。系统版本读 `robot.info().system_version` |
| `robot.services` | 平台服务：`ros2`、`obs_collector`、[host](../reference/services/host.md)、[tf](../reference/services/tf.md)、[urdf](../reference/services/urdf.md)、[kinematics](../reference/services/kinematics.md)、`ocs2`、[`xrt`](../reference/services/xrt.md)、[`inex`](../reference/services/inex.md)、[`media`](../reference/services/media.md)、[`mediamtx`](../reference/services/mediamtx.md)、[`rmw_zenohd`](../reference/services/rmw_zenohd.md)、[`time_sync`](../reference/services/time_sync.md)、[`vr_video`](../reference/services/vr_video.md)。观测存储用 `obs_collector.get_store()`，句柄状态用 `status()`，见 [服务管理](../usage/configuration/services.md) |
| `robot.environments` | 运行环境 `environments.ros2`（domain / 通信设置），只读写配置，见 [服务管理](../usage/configuration/services.md) |
| `robot.skills` | 五个技能：[frame_align](../reference/skills/frame_align.md)、`voice_aiui`、[`joystick_teleop`](../reference/skills/joystick_teleop.md)、[`vr_teleop`](../reference/skills/vr_teleop.md)、[`dataset_record`](../reference/skills/dataset_record.md)，见 [技能与扩展](../usage/configuration/skills.md) |
| `robot.scenarios` | 版本化场景库与受确认部署，见 [场景管理 Scenarios](../reference/scenarios.md) |
| `robot.manager` | 监督摘要、在线会话、单单元与整机部署控制，见 [监督与部署 Manager](../reference/manager.md) |
| `robot.strategies` | 策略 `recovery_strategy`（急停恢复相关配置） |
| `robot.configuration` | 整机配置的读取与下发（`get()` / `apply()`），见 [整机配置 Configuration](../reference/configuration.md) 与 [配置管理](../usage/configuration/configuration.md) |
| `robot.connection` | 连接状态查询与订阅（`is_connected()` / `subscribe()`），见 [连接与生命周期](../usage/basics/connection.md) |
| `robot.status()` | 整机快照 `RobotStatus`：原运行态 `mode` / `health` / `root_causes` / `domains`，以及槽位状态袋，见 [状态、故障与生命周期](../usage/data/status-faults.md) |
| `robot.faults()` | 按槽位聚合的故障快照 `RobotFaults` |
| `robot.self_check()` | 按需触发整机自检，汇总为 `RobotSelfCheck`；槽位级也有同名方法，见 [自检](../usage/diagnostics/self-check.md) |
| `robot.ping()` / `robot.freeze()` | 运行库往返时延探测；冻结观测侧的飞行记录器 |
| `robot.wait_ready()` | 等待已绑定且启用为必需的槽位就绪；`close()` / `with` 释放连接 |

## 核心术语

| 术语 | 含义 |
|------|------|
| Capability | 能力，一个可被调用的领域功能单元（如 IO、底盘、机械臂） |
| Skill | 技能，跨多个能力组合出的高层语义单元（如帧对齐、语音语义、手柄 / VR 遥操作、数据集录制） |
| Service | 平台服务，机器人侧的常驻进程，SDK 只做生命周期与配置操作 |
| Command | 命令，一次同步请求-响应的调用 |
| Operation | 操作，长时运行的可取消任务（如导航、轨迹、语音采集） |
| Channel | 通道，服务端主动推送的数据流（如相机图像、关节位置） |
| Event | 事件，订阅机制投递的单条消息 |
| Slot | 槽位，机器人上的可插拔能力安装位（如 `left_arm`、`head_camera`） |
| Robot Facade | 面向应用的统一入口 `Robot` |
| QoS | 通道服务质量档位：`"latest"` / `"realtime"` / `"reliable"`（字符串，打开通道时经 `qos_profile` 指定） |
| 状态袋（status bag） | 能力聚合状态快照，GET-only，不可订阅 |
| 诊断码 | 32 位错误 / 故障标识，文本由 [文本目录](../usage/diagnostics/catalogs.md) 渲染 |

## 客户端两层 API

| 层 | API | 说明 |
|----|-----|------|
| 产品层（Python） | `fabot.Robot` 及能力 / 技能 Proxy | 强类型、按槽位组织，**日常使用这一层** |
| 产品层（C++） | `fabot::Robot` 及槽位 Proxy | 与 Python 对应的 C++ 门面，见 [C++ API 参考](../../cpp/reference/index.md) |
| 核心层 | `fabot.core.SystemClient` / `SlotHandle` | 传输级 API，原始字节 payload，供高级用法与 SDK 内部使用 |

C++ 的传输层是 `fabot::client::SystemClient` / `SlotHandle`，返回 `Future<Result<T>>`；Python 的传输层抛异常。两套 SDK 共用同一套线协议与诊断码。

## 同步与异步

默认同步 API；`fabot.core.asyncio_client` 提供 asyncio 镜像（`SystemClient` / `SlotHandle` / `OperationHandle`）。

:::warning 不要在 SDK 的 I/O 线程里调用阻塞 API
在事件回调等 SDK 内部线程中调用同步接口会抛错（Python 抛 `ClientThreadError`）。在回调里只做轻量处理，把阻塞调用放到自己的线程。
:::

## 错误模型

SDK 抛出的协议错误统一是 `FabotError` 的子类，携带 `code`（诊断码）/ `retryable` / `trace_id`，以及本地 `message`；`category` 只是构造期分类标签，不随协议传递。按类别细分为 `Timeout` / `NotFound` / `InvalidArgument` / `ResourceConflict` 等，另有配置、适配与坐标系相关的 `ConfigurationConflict` / `AdapterMismatch` / `AdapterUnbound` / `FrameError` 系。完整层次与处理建议见 [错误处理](../usage/diagnostics/errors.md)。展示给人看的错误 / 日志 / 故障 / 指标文本用文本目录 `Catalogs`，用法见 [文本目录 Catalogs](../usage/diagnostics/catalogs.md)，签名见 [文本目录 Catalogs](../reference/catalogs.md)。

## 下一步

- [安装与配置](../../getting-started/install/index.md)：环境要求、安装 Python 与 C++ SDK、机器人系统安装与配置、版本配套
- [入门教程](./quickstart.md)：跑通第一个 Python 程序
- [第一个 C++ 程序](../../cpp/getting-started/quickstart.md)：建 CMake 工程并连机器人
- [常规操作](../usage/index.md)：连接、命令与长时操作、事件与通道、状态与故障、日志与指标、坐标系、配置、错误、文本目录、Mock
- [机器人系统运维与本地控制台](../../robot-system/operations.md)：`fabot` 命令、`fabot open` 界面、服务启停
- [Python API 参考](../index.md)：Robot 入口、文本目录、通用类型、15 个能力模块，以及技能与平台服务的完整接口
- [C++ API 参考](../../cpp/reference/index.md)：`fabot::Robot` 门面、核心类型、按域合并的能力页、Mock 与两套 SDK 的差异
