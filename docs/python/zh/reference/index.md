---
title: 参考总览
status: draft
description: Python API 参考总览：全部公开接口——能力 Capability（15 个模块 / 23 个槽位，经 robot.<slot> 访问）、技能 Skill（frame_align、voice_aiui、joystick_teleop、vr_teleop、dataset_record）、策略 recovery_strategy、平台服务（ros2、obs_collector、host、tf、urdf、kinematics、ocs2、xrt、inex、media、mediamtx、rmw_zenohd、time_sync、vr_video）与运行环境 environments.ros2；外加整机入口 Robot 与两个纯客户端工具 Catalogs、坐标系 API。
owner: fabot-core
updated: 2026-12-31
---

# 参考总览

本参考区覆盖 SDK 的全部公开 Python 接口，分五类入口：

| 入口 | 形态 | 公开名称 | 访问方式 |
|------|------|----------|----------|
| 能力 Capability | 机器人上的领域功能单元，装在槽位（Slot）上 | 15 个模块 / 23 个槽位 | `robot.<slot>` |
| 技能 Skill | 跨多个能力组合出的高层语义单元 | `frame_align`、`voice_aiui`、`joystick_teleop`、`vr_teleop`、`dataset_record` | `robot.skills.<name>` |
| 策略 Strategy | 急停恢复相关配置 | `recovery_strategy` | `robot.strategies.recovery_strategy` |
| 平台服务 Service | 机器人上的常驻进程 | `ros2`、`obs_collector`、`host`、`tf`、`urdf`、`kinematics`、`ocs2`、`xrt`、`inex`、`media`、`mediamtx`、`rmw_zenohd`、`time_sync`、`vr_video` | `robot.services.<name>` |
| 运行环境 | 只读写配置 | `environments.ros2` | `robot.environments.ros2` |

外加不占槽位的整机入口：`Robot` 本身（连接、`status()`、`info()`、急停、日志、指标、事件、`frames`、`urdf`、`kinematics`）、[整机配置 Configuration](./configuration.md)、[场景管理 Scenarios](./scenarios.md) 与 [监督与部署 Manager](./manager.md)，以及两个纯客户端工具——文本目录 `Catalogs` 与坐标系 API。

## 按需求找页面

| 你要做的事 | 去看 |
|------------|------|
| 建连接、设超时、等槽位就绪 | [Robot 入口](./robot.md) |
| 查某能力有哪些方法、参数默认值、返回字段 | 下表的对应模块页 |
| 分清 Command / Operation / 通道 / 事件的用法 | [命令与长时操作](../usage/basics/commands-operations.md)、[事件与数据通道](../usage/data/events-channels.md) |
| 把多路数据按帧对齐 | [帧对齐 FrameAlign](./skills/frame_align.md) |
| 语音转写、意图识别、合成播报 | [语音语义 VoiceAiui](./skills/voice_aiui.md) |
| 手柄遥操作 | [手柄遥操作 JoystickTeleop](./skills/joystick_teleop.md) |
| VR 遥操作 | [VR 遥操作 VrTeleop](./skills/vr_teleop.md) |
| 录制数据集 | [数据集录制 DatasetRecord](./skills/dataset_record.md) |
| 启停 XRT 服务 | [XRT](./services/xrt.md) |
| 配置 INEX 监测与查看诊断 | [INEX](./services/inex.md) |
| 申请视频流或管理媒体转发 | [Media](./services/media.md) / [MediaMTX](./services/mediamtx.md) |
| 检查时钟同步 | [TimeSync](./services/time_sync.md) |
| 配置 VR 视频或管理 ROS 2 路由 | [VR Video](./services/vr_video.md) / [RMW Zenoh](./services/rmw_zenohd.md) |
| 读写整机槽位绑定、技能/服务开关与主机运控设置 | [整机配置 Configuration](./configuration.md) |
| 读写场景库、预览并应用部署 | [场景管理 Scenarios](./scenarios.md) |
| 管理业务、模块与进程 | [监督与部署](./manager.md) |
| 启停 ROS 2 服务、调图访问与动作 | [ROS 2 服务 Ros2](./services/ros2.md) |
| 改观测数据的配额与保留策略 | [观测采集 ObsCollector](./services/obs_collector.md) |
| 主机诊断、运控设置暂存与应用 | [主机服务 Host](./services/host.md) |
| 查询或改写坐标边、工具、标定与动态流 | [坐标服务 Tf](./services/tf.md) |
| 按需加载当前 URDF、预取网格或订阅模型变更 | [模型服务 Urdf](./services/urdf.md)、[Robot 入口 · urdf](./robot.md#urdf) |
| 正逆运动学、限位查询、碰撞检测与轨迹预演 | [运动学服务 Kinematics](./services/kinematics.md) |
| 改 ROS 2 domain id / 路由器归属 | [运行环境配置 Ros2Environment](./services/ros2_environment.md) |
| 把诊断码翻译成人话 | [诊断码参考](./error-codes.md)、[文本目录 Catalogs](./catalogs.md) |
| 写坐标变换、查询外参 | [坐标系](./frames.md) |
| 拼装 `Pose3d` / `Twist3d` / `JointPositions` 等请求体 | [类型与枚举](./types.md) |

## 能力模块清单

能力经 `robot` 的槽位属性访问。同一能力可装在多个槽位上（左右臂、双电源、五路相机），每个槽位是同一套 API 的独立实例。`robot.slots` 是以槽位 id 为键的字典，值与槽位属性是同一批对象。

### 运动与执行

| 模块 | 槽位 | 能力 id | 能力域 | 覆盖内容 |
|------|------|---------|--------|----------|
| [运动 Motion](./motion.md) | `robot.motion` | `motion` | `motion` | 全身运动体制、全身关节 / 位姿目标、回零与预设 |
| [底盘 Chassis](./chassis.md) | `robot.chassis` | `chassis` | `motion` | 速度伺服、地图导航、站点导航与驻停 / 锁止 |
| [机械臂 Arm](./arm.md) | `robot.left_arm` / `robot.right_arm` | `arm` | `motion` | 单臂关节运动、末端位姿、六维力与柔顺控制 |
| [双臂 Arms](./arms.md) | `robot.arms` | `arms` | `motion` | 双臂耦合、导纳拖拽与同步轨迹 |
| [躯干 Body](./body.md) | `robot.body` | `body` | `motion` | 躯干关节运动、腰部位姿与速度伺服 |
| [头部 Head](./head.md) | `robot.head` | `head` | `motion` | 头部俯仰 / 偏航、位姿运动与约束模式 |
| [夹爪 Gripper](./gripper.md) | `robot.left_gripper` / `robot.right_gripper` | `gripper` | `motion` | 开合度、速度 / 力上限与伺服 |
| [灵巧手 Hand](./hand.md) | `robot.left_hand` / `robot.right_hand` | `hand` | `motion` | 多指开合度、关节与触觉阵列 |
| [升降柱 Lift](./lift.md) | `robot.lift` | `lift` | `motion` | 高度读写、绝对 / 相对运动、回零与伺服 |

旧的 `teleop` 能力槽位已删除，说明见 [遥操作 Teleop](./teleop.md)。手柄与 VR 遥操作改走技能。

### 感知

| 模块 | 槽位 | 能力 id | 能力域 | 覆盖内容 |
|------|------|---------|--------|----------|
| [相机 Camera](./camera.md) | `robot.head_camera` / `robot.chest_camera` / `robot.waist_camera` / `robot.left_wrist_camera` / `robot.right_wrist_camera` | `camera` | `perception` | 抓拍、标定、成像控制与 15 路数据流 |

### 人机交互与硬件

| 模块 | 槽位 | 能力 id | 能力域 | 覆盖内容 |
|------|------|---------|--------|----------|
| [语音 Voice](./voice.md) | `robot.voice` | `voice` | `interaction` | 麦克风采集、扬声器播放、音量与唤醒词 |
| [面屏 Screen](./screen.md) | `robot.screen` | `screen` | `screen` | 面屏文本 / 图片 / 视频显示 |
| [灯效 Light](./light.md) | `robot.light` | `light` | `light` | 灯带模式、颜色、亮度与动画周期 |
| [电源 Power](./power.md) | `robot.power_1` / `robot.power_2` | `power` | `power` | 电量、电压、电流、温度与充电状态 |
| [IO](./io.md) | `robot.io` | `io` | `io` | GPIO 线占用、释放、电平读写与芯片枚举 |

## 技能与平台服务

这两类入口不在槽位体系里，形态与能力 Proxy 相近但不经槽位解析。各自有一页概览加每实体一章。

| 入口 | 实体 | 章节 |
|------|------|------|
| 技能 Skills | [`frame_align`](./skills/frame_align.md)（帧对齐）/ [`dataset_record`](./skills/dataset_record.md)（数据集录制）/ [`joystick_teleop`](./skills/joystick_teleop.md)（手柄遥操）/ [`vr_teleop`](./skills/vr_teleop.md)（VR 遥操）/ [`voice_aiui`](./skills/voice_aiui.md)（语音语义） | [技能概览](./skills/index.md) |
| 策略 Strategies | `recovery_strategy`（急停恢复相关配置） | [平台服务概览 · 策略](./services/index.md#策略) |
| 平台服务 Services | [`host`](./services/host.md)、[`ros2`](./services/ros2.md)、[`obs_collector`](./services/obs_collector.md)、[`ocs2`](./services/ocs2.md)、[`xrt`](./services/xrt.md)、[`inex`](./services/inex.md)、[`media`](./services/media.md)、[`mediamtx`](./services/mediamtx.md)、[`rmw_zenohd`](./services/rmw_zenohd.md)、[`time_sync`](./services/time_sync.md)、[`vr_video`](./services/vr_video.md)、[`tf`](./services/tf.md)、[`urdf`](./services/urdf.md)、[`kinematics`](./services/kinematics.md) | [平台服务概览](./services/index.md) |
| 运行环境 | `environments.ros2`（domain id / 本机隔离 / 路由器） | [运行环境配置 Ros2Environment](./services/ros2_environment.md) |

技能是否部署由机器人配置决定，先读 `is_available` 再调用其余成员，见 [技能与扩展](../usage/configuration/skills.md)；服务的管理约定见 [平台服务管理](../usage/configuration/services.md)。

## 统一的 Proxy 骨架

每个能力 Proxy 都有下列公共成员，因此各模块页只写该能力特有的部分。技能 Proxy 是其中的子集：没有 `as_adapter`，但仍可读写自己的配置域。能力槽位仍有 `as_adapter`。

**身份与句柄**

| 成员 | 说明 |
|------|------|
| `slot_id` | 槽位 id，如 `"left_arm"` |
| `handle` | 槽位句柄 `SlotHandle`，惰性解析；未绑定时访问会抛错 |

**健康与生命周期**

| 成员 | 说明 |
|------|------|
| `health()` | 健康状态 `SlotHealth`（`is_usable` / `lifecycle` / `health` / `standing_faults` / `pbit_completed`） |
| `lifecycle()` | 生命周期快照 `CapabilityLifecycleSnapshot` |
| `faults()` | 当前故障袋 `Faults`（`revision` + `records`） |
| `self_check(...)` | 主动执行该槽位自检，返回 `SelfCheckReport`；会写入故障锁存，见 [自检](../usage/diagnostics/self-check.md) |
| `ping(...)` | 运行库往返时延探测 `PingReport` |

**事件**

| 成员 | 说明 |
|------|------|
| `events.fault_changed` | 故障集合变化，payload 为 `Faults` |
| `events.lifecycle_changed` | 生命周期变化，payload 为 `CapabilityLifecycleSnapshot` |
| `events.subscribe(cb)` | 通配订阅该槽位的全部事件 |

部分能力另有专属事件（如 `camera` 的 `camera_session_changed`、`lift` 的 `lift_state_changed`），见各模块页。

**配置与 adapter**

| 成员 | 说明 |
|------|------|
| `has_adapter` | 是否已绑定 adapter |
| `as_adapter(type)` | 转为具体 adapter 的强类型视图，取适配器私有扩展 |
| `get_config()` | 读该槽位配置域，返回强类型 dataclass |
| `set_config(cfg)` | CAS 提交，冲突抛 `ConfigurationConflict` |
| `edit_config()` | 上下文管理器，退出时只提交变化的域 |

规则见 [配置管理](../examples/configuration.md)。部分 Proxy 还有身份与坐标系属性：机械臂有 `side` / `base_frame` / `eef_frame` / `tcp_frame` / `ft_frame`；夹爪与灵巧手有 `side`；底盘有 `base_frame` / `map_frame` / `odom_frame`；躯干、头部、双臂有 `base_frame`（头部另有 `eef_frame`）；相机有 `color_frame` / `depth_frame` / `imu_frame`；电源有 `id`。

## 模块页怎么读

能力、技能与平台服务的参考页现在都按同一套骨架组织：

1. **页首卡片**：能力 id、槽位、能力域、版本、资源锁、导入路径，以及 Command / Operation / Channel / 状态袋计数。
2. **核心概念与工作模型**：分层、单位、前置条件与边界，并配一张流程图。
3. **快速上手**：只调用真实方法，并检查返回结果。
4. **API 速查索引**：固定五列（`入口 | 类型 | 默认超时 | 资源锁 | 说明`），带页内锚点与类型徽章。
5. **代理属性**（可选）：只读身份或坐标系属性；没有则整节省略。
6. **方法**：统一使用 `方法` 节名，Command 与 Operation 通过徽章区分；不超过 10 个时用扁平的 `###` 标题，超过 10 个时按功能分组、具体方法用 `####`。签名块是权威来源。
7. **数据通道**。
8. **事件**：模块专属事件，以及公共的 `fault_changed`、`lifecycle_changed` 与通配 `subscribe`。
9. **数据类型与枚举**：本模块类型只在这里定义一次，方法节用锚点回指，不重复贴字段表。
10. **状态、故障与资源并发**，最后是 **相关**。这里写明有没有 `status()` 状态袋、资源名与策略（`queue` / `reject`），以及典型故障。

公共 Proxy 成员收在折叠面板里，不在各方法下重复。

字段名用下划线写法（`frame_id`、`group_id`）；生成类型同时接受驼峰别名（`frameId`），两者等价。

## 文档对应的 SDK 基线

本站对应 **fabot-sdk 1.2.0-alpha.5**。当页面描述与已安装的包不一致时，以已安装的包为准：先看 `fabot.__version__` 与 `robot.sdk_version`，再查 [版本配套](../../robot-system/compatibility.md)。

新增或调整接口后，可运行 `npm run check:api` 校验文档里出现的每个 `robot.*` 调用名在 `Robot.mock()` 上确实存在。
