---
title: 更新日志
status: draft
owner: fabot-core
updated: 2026-12-31
---

# 更新日志

按 SDK 版本倒序列出对外可见的变更。每个版本与同版本号的机器人系统配套；最近一个正式版是 `1.1.0`（已冻结在 `v1.1.0` 分支），`main` 跟进 `1.2.0` 开发线。产品仍在快速迭代，暂不提供跨版本的兼容性承诺，版本号读法与升级步骤见 [版本配套](../robot-system/compatibility.md)。

顶栏版本下拉可切换各版本对应的文档；某个历史版本的更新日志只包含到该版本为止的条目。

## 1.2.0-beta.2 之后（开发中）

2026-12-31

### 新增

- [双臂](./reference/arms.md)（`get_pose`、`servo_pose`、`move_pose`、`move_pose_relative`、`move_pose_path`、`move_pose_arc_by_points`、`move_pose_arc_by_center`）与[全身运动](./reference/motion.md)（`servo_pose`、`move_pose`）支持分别指定左右末端 `left_end_frame` 与 `right_end_frame`。
- [运控服务](./reference/services/ocs2.md)新增 `tuning` 配置域，支持在模块配置与场景版本中保存、切换和还原场景运控调参（隔离本机连接与标定）。
- [场景管理](./reference/scenarios.md)按模块配置声明生成临时可改字段目录，新增内置 VR 遥操场景（`current().builtins["vr_teleop"]`）与 [VR 遥操](./reference/skills/vr_teleop.md) `preset` 会话预设域（`translation_scale`、`rotation_scale`、`sample_timeout_ms`）。
- [数据集录制](./reference/skills/dataset_record.md)在自动对齐时支持按需选录胸部（`chest_camera/color`）和腰部（`waist_camera/color`）彩色相机（默认关闭）；录制工作台默认展开录制设置并前台自动监听原版 VR 录制组合键。

### 变更与兼容性

- **破坏性变更**　先升级服务端，再将 `arms` 与 `motion` 原共享 `end_frame` 拆为 `left_end_frame` 与 `right_end_frame`。新版 `arms.get_pose()` 默认读取各侧活动 TCP（无工具时取法兰），需要法兰读数时显式传入 `left_end_frame="left_eef", right_end_frame="right_eef"`；任一侧缺反馈返回 `NotReady`。`arms.move_pose_relative` 与 `arms.move_pose_arc_by_center` 仅支持本侧法兰，传入其他末端报 `NotSupported`。详见[迁移指引](./usage/testing/migration.md)。

### 修复

- 恢复双臂关节目标（`command_target`）优先采集控制器位置命令并在断流超过 100 ms 后拒绝用反馈补帧；开录缺帧等待一个采集超时窗口后返回 `NotReady`（`sources_not_ready`）并提示缺失源，控制台支持一键取消勾选缺失目标。
- 优化控制台弱网显示与运动控制面板短暂反馈异常后的草稿保留和复核，减少遥操快捷键与实时反馈闪烁。

## 1.2.0-beta.2

2026-12-31

### 新增

- [机器人系统运维](../robot-system/operations.md)新增 `fabot motion start [--with-deps]` 与 `fabot motion stop [--cascade]`，复用模块控制启停本机运控。
- 控制台固定展开双臂参数与标定，支持整组 JSON 复制与校验粘贴。

### 修复

- [躯干](./reference/body.md)在全身控制（WBC）下执行 `move_joint` / `move_joint_path` 从 OCS2 经 HOLD 切换到 MOVEJ 时，到位后自动恢复被控制器重置的原躯干模式。
- 运控接口按后端能力判断支持情况（区分协议不支持、控制器不匹配与反馈缺失）。
- 修复控制台在运控存在下游依赖模块时无法确认级联停止的问题。

## 1.2.0-beta.1

2026-12-31

### 新增

- [临时场景](./reference/scenarios.md#enter)支持按实例申请和释放模块，[机载 VR 3.14](./reference/skills/vr_teleop.md)、[手柄遥操 1.3](./reference/skills/joystick_teleop.md)与[数据集录制 6.1](./reference/skills/dataset_record.md)均支持独立自动回收绑定（`current().temporary_bindings`）。首次安装自动关联默认场景。
- [帧对齐 2.1](./reference/skills/frame_align.md#framealignconfig)可手动选择通道、锚点与必选项。录制前检查相机绑定和通道选择。
- [全身运动](./reference/motion.md#move_joint_trajectory)新增具名关节轨迹和底座控制。补充控制器目标查询、驱动阻抗状态和夹爪物理位置接口。

### 变更与兼容性

- [手柄遥操 1.3](./reference/skills/joystick_teleop.md#start)保留无参 `start()`，新增可选 `temporary_binding`；显式构造请求对象时由 `Empty` 改为 `StartOptions`。

### 修复

- 回零按控制器关节顺序核对目标。重复或过期反馈不能确认到达。

## 1.2.0-alpha.5

2026-12-31

### 新增

- [单臂](./reference/arm.md#servo_joint)、[双臂](./reference/arms.md#servo_joint)、[头部](./reference/head.md#servo_joint)、[躯干](./reference/body.md#servo_joint)和[全身](./reference/motion.md#servo_joint)支持 `servo_joint`。

### 修复

- 命令完成后先释放资源再返回回执。

## 1.2.0-alpha.4

2026-12-31

### 新增

- [平台服务](./reference/services/index.md) 统一开放启停与配置，新增媒体、时间同步等五个句柄。录制工作台整合监看、管理和回放。
- [INEX 监测服务](./reference/services/inex.md) 支持本机配置与状态查询。[单元状态](./reference/manager.md#unit_status) 可返回运行诊断。

### 变更与兼容性

- **破坏性变更**　移除 `camera_sync` 和对齐视图。[录制 6.0](./reference/skills/dataset_record.md) 用 `sources_json` 替代配方。VR 改用 `pico.chassis_source`。模块状态移除 `controllable`，升级前请看[迁移指引](./usage/testing/migration.md)。
- 络石左右臂均不支持 `get_enable` 和 `set_enable`。即使已有使能反馈，查询、使能和去使能也会在读取反馈或下发命令前被拒绝。

### 修复

- 兼容络石阻抗模式回读值的大小写差异，修复整机包缺少 Python SDK wheel 的问题。
- 优化运控命令和逐帧订阅。质心计算按同帧关节名匹配，缺少末端位置时跳过该帧。
- 恢复录制预览和回放中的头部显示。同帧缺少反馈的头部关节只在画面中按零位显示。

## 1.2.0-alpha.3

2026-12-30

### 新增

- [业务和模块控制](./reference/manager.md#workload) 支持按依赖启停、追踪操作和处理暂存。[场景管理](./reference/scenarios.md) 支持嵌套切换、按检查点还原和重新应用。
- [单臂](./reference/arm.md#move_linear)与[双臂](./reference/arms.md#move_linear)在分体 MOVEJ 模式下支持 `move_linear` 与 `move_circle_ik`。自研底盘支持按当前模式下发速度。
- [机器人模型](./reference/services/urdf.md) 支持按需读取轻量外观。

### 变更与兼容性

- **破坏性变更**　[录制 3.0](./reference/skills/dataset_record.md) 按数据集直接开录，移除录制会话、标注和任务描述参数。升级时同步更新客户端、控制台和录制工具。
- [运维命令](../robot-system/operations.md) 按功能分组，控制台随管理服务启动。
- 帧对齐的移动视图默认关闭，可按需启用。

## 1.2.0-alpha.2

2026-12-30

### 修复

- 补齐双臂控制器链路超时告警的中英文提示。

## 1.2.0-alpha.1

2026-12-29

### 新增

- VR 协议 3.13 增加可用操作提示。

### 变更与兼容性

- **破坏性变更**　[帧对齐](./reference/skills/frame_align.md) 统一通过技能抓取和订阅，移除独立客户端会话。

### 修复

- 修复移动 VR 录制，并在会话缺少语音合成结果时改播 NLP 回答。

## 1.2.0-dev.24

2026-12-29

### 变更

- **破坏性变更**　[普通手柄 2.0](./reference/skills/joystick_teleop.md) 移除会话接口，改用同步 `start()`、`stop()` 和 `status()`。请同步升级 SDK、机器人系统与控制台。
- **破坏性变更**　[VR 3.11](./reference/skills/vr_teleop.md) 移除 `calibrate` 和 `acquire_control`。使用 `execution_path` 选择跟随，或从预览调用 `request_follow`。会话快照新增移动录制来源。

- **破坏性变更**：[场景管理](./reference/scenarios.md) 移除内置模板，统一为 8 个方法。用 `list` 的 `include_activity` 和 `current` 的 `include_meta` 读取记录和元数据。用 `update` 保存，`remove` 删除，`activate` 的 `start` 选项替代 `manager.apply_and_start`，回执统一由 Manager 的 `result` 查询。场景对象、整机运行态和回执改为数据类，请用属性访问。
- [数据集录制](./reference/skills/dataset_record.md) 支持 SDK 和 VR 移动操作配方，[帧对齐](./reference/skills/frame_align.md) 新增平面速度样本。
- Python 依赖更新为 `flatbuffers==25.12.19`，Linux x86_64 默认安装 `iceoryx2==0.10.1`。

### 新增

- 只读运动学服务：[`robot.kinematics` / `robot.services.kinematics`](./reference/services/kinematics.md)，支持 `compute_fk`、`compute_ik`、`get_motion_limits`、`check_collision`、`validate_trajectory` 与 L1 / L2 / L3 可信度判定，不申请控制锁。
- 模型快照与变更订阅：[`robot.services.urdf`](./reference/services/urdf.md) 升级至 `0.2.0`，新增 `query_manifest`、`model_changed` 通道及 `auto` / `runtime` / `installed` 来源与资源角色；`robot.urdf` 新增 `info()`、按角色 `prefetch()`、`joint_positions()`（含最多 8 级 mimic）与磁盘缓存；整机事件新增 `robot.events.model_changed`；`robot.info().urdf` 新增 `snapshot`、`model_id`、`source`、`execution_mode`、`consistency`、`config_digest`、`complete`。
- 数据集录制：[`robot.skills.dataset_record`](./reference/skills/dataset_record.md) 新增 `delete_vr_episode`、`discard_current`、`read_frames`（分页回放帧）与 `read_recording`（MCAP 分段读取）；`open_session` 支持 `sources_json` 选择录制子集。
- 关节阻抗控制：`arm` / `arms` 的 `get_impedance` / `set_impedance` 扩展支持 iNex 双臂（保留驱动刚度）。
- 机器人系统运维：新增 `fabot motion inex prepare` 管理真机 iNexus 运行环境，见 [机器人系统安装与升级](../robot-system/install.md) 与 [机器人系统运维与本地控制台](../robot-system/operations.md)。

### 变更

- 运控启动配置：[`robot.services.ocs2`](./reference/services/ocs2.md) 的 `launch.vr_route` 新增 `auto` 并成为默认值。
- 底盘导航前置条件：自研底盘的 `move_pose`、`move_pose_relative` 与 `move_station` 均要求底盘处于 `AUTONOMOUS`，否则返回 `PreconditionFailed`（不自动切换）。
- 运维命令参数校验：`fabot start/stop/restart` 与 `fabot-admin start/stop/restart` 拒绝 `--unit`、`--follow` 等无关参数（退出码 2）。

### 历史开发线追记（1.2.0-dev.19）

### 新增

- 整机信息：`robot.info()` 返回 `RobotInfo`（`system_version`、能力槽位、铭牌、物料、接线、模型资源摘要）。
- 模型：`robot.urdf.load()` 按需加载当前 URDF（`xml` / `read_asset` / `export_to`）；清单与分块读取见 [`robot.services.urdf`](./reference/services/urdf.md)。
- 坐标服务：[`robot.services.tf`](./reference/services/tf.md)（查询、改边、工具、标定、动态流）。客户端 `robot.frames` 仍在。
- 帧对齐：技能 [`robot.skills.frame_align`](./reference/skills/frame_align.md)，以及客户端会话 `robot.align`。
- 主机服务：[`robot.services.host`](./reference/services/host.md)（诊断、运控设置暂存与应用）。
- 运控服务：[`robot.services.ocs2`](./reference/services/ocs2.md) 按 launch 配置启动运控，默认硬件是 mock。
- 相机 launch 文件：独立服务句柄 `orbbec_sdk_ros2` 已不在 SDK 里。改用 [`robot.services.host.orbbec_launch_files`](./reference/services/orbbec_sdk_ros2.md)。
- 策略：`robot.strategies` 下的 `recovery_strategy`（急停恢复相关配置）。
- 事件：`robot.events.reset_pressed()`，整机复位按钮长按。
- 单臂：`get_impedance` / `set_impedance`。`DISABLED` 回到位置控制；`LOW` 与 `HIGH` 都是关节阻抗拖拽，当前控制器读回都是 `HIGH`，且不改刚度。
- 升降柱：高度点 `get_height_points` / `save_height_point` / `delete_height_point` / `move_height_point`。`HeightPoint` 为 `name` 与 `height`（米）。
- 坐标系：新增 `set_default_tool`（空工具名表示法兰）与 `tree()`。
- 相机：`capture_compressed`（JPEG，`max_edge` / `jpeg_quality` / `reuse_ms`），以及 `color_compressed` / `depth_compressed` / `registered_depth_compressed` 三条通道。
- 连接：`connect` / `from_config` / `from_endpoint` / `from_backend` 可传 `mock_slots`，按槽位混用真机与本地 Mock。`is_mock_slot(slot_id)` 查询某槽是否在本地 Mock。
- 会话：`events.sdk_connected` / `sdk_disconnected`；`manager.sdk_sessions()` 读在线客户端（含 `client_ip`）。
- 配置：`configuration.motion` 的 `plan` / `settings` / `stage` / `apply`，`configuration.camera.orbbec_launch_files`。
- 观测：`obs_collector.query_metrics` 与 `query_metrics_page`。
- 错误：`ErrorDiagnostics` 增加 `description`（失败原因）与 `advice`（排查建议，跟语言）；可用 `localized()` 与 `with_context()`。

### 变更

- 整机快照：原先的 `state()` 改为 `robot.status()`，返回 `RobotStatus`（含原运行态 `mode` / `health`，以及槽位状态袋）。
- 版本：原先的 `version()` 去掉。系统版本读 `robot.info().system_version`；SDK 版本用属性 `robot.sdk_version`。
- 急停：`robot.estop.state()` 改为 `robot.estop.status()`。
- 日志历史：`robot.logs.history()` 改为 `robot.services.obs_collector.query_logs(...)`。
- 观测存储：`robot.obs.store()` 改为 `robot.services.obs_collector.get_store()`。
- 服务状态：句柄上的 `state()` 改名为 `status()`。
- 底盘：去掉 `get_stations` 别名，只保留 `get_station`。站点 id 改为字符串。
- 关节读取：去掉 `get_joints` 别名，只用 `get_joint`（臂、双臂、躯干、头、全身、夹爪、灵巧手）。
- 双臂到位：`set_arrival_thresholds` 的姿态容差默认值改为 `0.635`。关节与位姿运动增加左右分侧容差。
- 全身运动：`move_joint` / `move_pose` 增加各链分侧容差。未参与本次运动的链，分侧容差不能大于 0。
- 语音语义：`voice_aiui.get_state()` 改为 `get_status()`。
- 面屏：去掉 `get_state` 别名，只保留 `get_status`。
- 相机与多相机同步：`capture` / `capture_synced` 增加 `rpc_timeout_ms`。不传时，调用超时就是请求里的 `timeout_ms`（相机 8000，同步 5000）。
- 坐标系：`set_frame` / `set_tool` 的 `persist=True` 会写到已连接的机器人。
- 升降柱：去掉 `get_enable` / `set_enable`。位置命令、`servo_height` 与回零仍会自行完成故障恢复并使能。

### 兼容性

- 上述改名是破坏性变更。对照见 [从 1.1.0 文档迁到当前开发线](./usage/testing/migration.md#从-110-文档迁到当前开发线)。

2026-12-24 追记

### 新增

- 技能：[`robot.skills.joystick_teleop`](./reference/skills/joystick_teleop.md)、[`robot.skills.vr_teleop`](./reference/skills/vr_teleop.md)、[`robot.skills.dataset_record`](./reference/skills/dataset_record.md)。
- 服务：[`robot.services.xrt`](./reference/services/xrt.md)。
- 场景库：`robot.scenarios`（`list` / `inventory` / `module_config` / `catalog` / `current` / `get_template` / `create_from_template` / `get` / `save` / `delete` / `preview` / `preview_system` / `preview_restore` / `apply` / `result`），见 [Robot 入口](./reference/robot.md#scenarios)。Mock 连接会失败。
- 运动：`get_control_owner` / `get_active_stack` / `get_wbc_capabilities` / `set_home_joint_reference`，见 [运动 Motion](./reference/motion.md)。

### 删除

- 能力槽位 `teleop`（`robot.teleop`）。`RobotFaults` 不再有 `teleop` 袋；`mock_slots` 也不再接受 `teleop`。手柄与 VR 遥操作改走上面的技能。旧页见 [遥操作 Teleop](./reference/teleop.md)。

### 变更

- 帧对齐技能：`get_views` 改为 `list_views`，`capture_aligned` 改为 `capture`，去掉 `get_snapshot`，新增 `read_streams`。见 [帧对齐](./reference/skills/frame_align.md)。
- 客户端会话 `robot.align`：`capture_aligned` 改为 `capture`。见 [Robot 入口](./reference/robot.md#align)。
- 技能 Proxy 不再提供 `as_adapter`。能力槽位仍有。
- 升降柱：去掉 `set_height_zero`。见 [升降柱 Lift](./reference/lift.md)。

### 兼容性

- 删除 `teleop` 槽位、帧对齐改名、升降柱去掉 `set_height_zero` 是破坏性变更。对照见 [从 1.1.0 文档迁到当前开发线](./usage/testing/migration.md#从-110-文档迁到当前开发线)。

## 1.1.0

2026-11-20 · 正式版

### 新增

- 运动：`move_*` 接口支持时长 / 速度双模式，新增 `mode`（`TimingMode.DEFAULT` / `DURATION` / `VELOCITY`）与 `velocity` / `acceleration` / `jerk` 参数。`DEFAULT` 沿用槽位缺省；`DURATION` 显式指定总时长；`VELOCITY` 由速度约束求解时间最优时长（求解值是下界）。覆盖 `arm` / `arms` / `body` / `head` / `motion` / `gripper` / `hand` / `lift`。
- 安装：机器人系统包内置同版本 SDK wheel，新增 `fabot sdk` 命令（`show` / `export` / `install` / `upgrade` / `init`），见 [安装 Python SDK](./getting-started/install.md)。
- 日志：`robot.logs.history()` 查询历史日志（`limit` / `slot` / `unit` 过滤），`robot.logs.emit()` / `debug` / `info` / `warn` / `error` 上报自定义日志，`robot.logs.freeze()` 冻结飞行记录器，见 [日志、指标与可观测性](./usage/diagnostics/observability.md)。
- 指标：`robot.metrics` 全新入口——`subscribe()` 订阅、`snapshot()` 读 SDK 自身计数、`records()` 导出为 `MetricRecord`，`gauge` / `counter` / `histogram` 上报自定义指标。
- 坐标系：`robot.frames`（`FrameSystem`）提供 `lookup` / `transform` / `transform_points` / `lookup_full` / `scoped_frame`，配套 `Transform3d` 代数与像素几何函数，不依赖 ROS，见 [坐标系与变换](./usage/data/frames.md)。
- 事件：`robot.events.emit()` 向事件总线上报自定义事件；`robot.events.subscribe()` 支持 `name` / `slot` 过滤。
- 技能：新增 `robot.skills.camera_sync`（多相机时间配对）与 `robot.skills.voice_aiui`（转写、意图与语义播报），见 [技能与扩展](./usage/configuration/skills.md)。
- 遥测：`robot.ping()` 探测运行库往返时延，槽位 Proxy 上也有同名方法。
- 升降柱：新增 `lift` 能力（`robot.lift`）——高度读写、绝对 / 相对运动、回零、伺服与高度状态流，见 [升降柱 Lift](./reference/lift.md)。
- 观测存储：新增 `robot.obs.store()`，查询观测采集器的配额、目录占用与冻结文件清单，见 [日志、指标与可观测性](./usage/diagnostics/observability.md)。
- 运行环境：新增 `robot.environments.ros2`（domain id / 通信设置，只读写配置），见 [平台服务管理](./usage/configuration/services.md)。
- 平台服务：新增 `robot.services.ros2`（ROS 2 图访问）与 `robot.services.obs_collector`（观测采集）句柄，见 [平台服务管理](./usage/configuration/services.md)。
- 底盘：新增 `stop()`（平台侧刹停）与 `get_odometer()`（累计里程）。
- 语音：新增 `configure_wakeword()` 设置唤醒词短语与阈值。
- 相机：新增 `perf_frame_shm()`，用合成帧测共享内存分帧时延。
- 文档：新增 [诊断码参考](./reference/error-codes.md)、[并发、线程与安全](./usage/basics/concurrency-and-safety.md)、[时间基准与坐标系约定](./usage/basics/conventions.md) 与 [从 1.0.x 迁移到 1.1.0](./usage/testing/migration.md)。

### 变更

- 等待参数统一改名：`gripper` / `hand` / `chassis` 请求里的 `duration` 与到达阈值的 `max_timeout_s` 统一改为 `wait_timeout`；`lift` 与 `head.move_pose` 没有控制器时长参数，原来的 `duration` 与 `wait_timeout` 合并为一个总等待预算。
- 状态模型：`RobotState` 拆分为 `mode`（`RobotMode`）与 `health`（`HealthState`）两条独立的轴，新增 `root_causes`（`DiagnosticReason`）与 `domains`（`DomainHealth`），并提供 `is_normal` / `is_fatal` 等便捷属性。原 `.state` / `.reasons` 写法不再适用。
- 故障：故障袋统一为 `Faults(revision, records: list[FaultState])`，`FaultState` 由 `code`（诊断码）/ `source` / `state` / `severity` / `timestamp_us` 组成，替代按名称展开的字段。
- 错误：`FabotError` 以 32 位诊断码为主标识，`category` 只在本地构造期用于选择子类、不随协议传递；`retryable` 由子类推导（`Timeout` / `ResourceConflict` / `TransportError` / `Unavailable`）。
- 文本目录：`Catalogs` 改为按诊断码 `0xXXXXXXXX` 查表，新增 `format_metric`；`format_fault` 不再需要 `capability_id`。
- 相机：`capture()` 返回完整的 `FrameSet`（彩色 / 深度 / 配准深度 / 红外 / 置信度），新增 `get_calibration()`（含内外参、基线与深度换算）、`get_imaging()` / `set_imaging()`，通道从 5 条扩到 12 条。能力激活后默认自动开流。
- 底盘：`servo_twist` / `move_pose` / `move_pose_relative` / `move_station` 取代原 `move` / `move_relative` / `navigate_to_station` / `pause` / `resume`（`stop` 保留）；`get_station()` 取代 `list_stations()`；新增 `set_pose`（重定位）、`get_twist` / `get_stage` / `get_odometer`、驻停 / 锁止 / 暂停读写与速度加速度上限。
- 机械臂 / 双臂 / 躯干 / 头部：运动接口统一为 `move_joint` / `move_joint_path` / `move_pose` / `move_pose_relative` / `move_pose_path` / `move_pose_arc_by_points` / `move_pose_arc_by_center`；`servo_pose` / `servo_twist` 为短周期伺服；新增到达阈值与速度 / 加速度上限读写。
- 运动：以 `get_mode` / `set_mode`（`MotionMode`）取代 FSM 接口，新增 `get_wbc_state` / `get_center_of_mass` / `move_home` / `move_preset` 与全身关节 / 位姿目标。
- 夹爪 / 灵巧手：开合度用归一化 [0, 1]；速度与力上限改为持久设置；灵巧手新增五指触觉阵列与 `tactile()` 通道。
- 语音：硬件能力聚焦采集与播放（`listen` / `play_audio` / `begin_playback` / `write_audio` 与三条通道），语义功能迁到 `voice_aiui` 技能。
- 灯效：`set_mode` 增加 `target_light`，`LightStatus` 字段改为 `period_ms` / `led_count`。
- 配置：能力 / 技能配置域改为 `get_config()` / `set_config()` / `edit_config()`，整机绑定走 `robot.configuration`；`edit_config()` 只提交变化的域。

### 兼容性

- **破坏性变更**：状态模型、故障结构、参数名与多数运动方法名都与 1.0.x 不同，详见 [从 1.0.x 迁移到 1.1.0](./usage/testing/migration.md)。

  - 显式指定运动时长必须带 `mode=TimingMode.DURATION`——只写 `duration=2.0` 不再生效。
  - 夹爪 / 灵巧手 / 升降柱 / 底盘的旧 `duration` 参数改名为 `wait_timeout`。
  - `positions` 改为 `get_joint().positions`；状态读 `.mode` / `.health`，不再读 `.state` / `.reasons`。

- 线协议仍为 `fabot/v1`，SDK 与机器人系统按同一产品版本号配套发布。

## 1.0.2

2026-10-23 · 里程碑版本

### 新增

- 相机：新增 `get_intrinsics()`，读取彩色 / 深度两路内参（K 与畸变，不含外参），见 [相机 Camera](./reference/camera.md)。
- 槽位：新增 `robot.waist_camera`；相机槽位由 4 个增至 5 个，整机槽位由 22 个增至 23 个，见 [Robot 入口](./reference/robot.md#slots)。
- 服务：新增 `robot.services.orbbec_sdk_ros2`（Orbbec ROS 相机后端，默认不启动），见 [平台服务管理](./usage/configuration/services.md)。

### 兼容性

- 无破坏性变更：`fabot/v1` 接口保持兼容，1.0.0 / 1.0.1 的应用代码可继续运行。

## 1.0.1

2026-09-21 · 仅运行时修复

- SDK 公开接口无变化；机器人端修复了运行库隔离问题，避免与系统中其它版本的通信库冲突。
- 仍建议把 SDK 升到 1.0.1，保持两端版本一致，见 [版本配套](../robot-system/compatibility.md)。

## 1.0.0

2026-09-17 · 首个正式版

- 首次对外发布的 `fabot-sdk`（import 名 `fabot`）：16 个能力模块、22 个槽位、`fabot/v1` 接口，要求 Python ≥ 3.12。
- 运行时依赖按精确版本锁定，见 [安装 Python SDK](./getting-started/install.md) 的依赖表。
- 从零开始建议先看 [第一个程序（Python）](./getting-started/quickstart.md)。
