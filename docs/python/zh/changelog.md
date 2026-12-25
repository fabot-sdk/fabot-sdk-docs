---
title: 更新日志
status: draft
owner: fabot-core
updated: 2026-12-25
---

# 更新日志

按 SDK 版本倒序列出对外可见的变更。每个版本与同版本号的机器人系统配套；最近一个正式版是 `1.1.0`（已冻结在 `v1.1.0` 分支），`main` 跟进 `1.2.0` 开发线。产品仍在快速迭代，暂不提供跨版本的兼容性承诺，版本号读法与升级步骤见 [版本配套](../robot-system/compatibility.md)。

顶栏版本下拉可切换各版本对应的文档；某个历史版本的更新日志只包含到该版本为止的条目。

## 1.2.0-dev

2026-12-16 · 当前开发线（站点版本 1.2.0-dev.19，尚未冻结）

2026-12-17 追记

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
