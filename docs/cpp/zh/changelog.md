---
title: 更新日志
status: draft
owner: fabot-core
updated: 2026-12-31
---

# 更新日志

按版本倒序列出 C++ SDK 的对外可见变更。C++ 与 Python 同源同版本，版本内容主体相同；本页只列 C++ 侧可见的部分，完整的 SDK 变更见 [Python 更新日志](../python/changelog.md)。

## 1.2.0-beta.2 之后（开发中）

2026-12-31

### 新增

- [双臂](./reference/arms.md)与[全身运动](./reference/motion.md)支持分别指定左右末端 `left_end_frame` 与 `right_end_frame`。
- [运控服务](./reference/services/ocs2.md)新增 `tuning` 场景调参域；[场景管理](./reference/scenarios.md)新增 `State::builtins`（如 `builtins.at("vr_teleop")`）、`Spec::bind_to` 与 `Session::session_config`，`TemporaryField` 数值范围改为 `std::optional<double>`（`min` / `max` / `exclusive_min`）；[VR 遥操](./reference/skills/vr_teleop.md)新增 `preset` 会话预设域。
- [数据集录制](./reference/skills/dataset_record.md)支持自动对齐时按需选录胸部和腰部彩色相机，开录缺帧等待后返回 `NotReady`（`sources_not_ready`）并标出缺失源。

### 变更与兼容性

- **破坏性变更**　先升级服务端，再将 `arms` 与 `motion` 的共享 `end_frame` 拆为 `left_end_frame` 与 `right_end_frame`。C++ 查询请求换用 `fabot::arms::DualPoseQuery`（位置重载为 `get_pose(frame_id)` 或 `get_pose(frame_id, left_end_frame, right_end_frame)`），位姿运动请求结构体追加 `BySide`（如 `fabot::arms::PoseMoveBySide`、`fabot::motion::PoseMoveBySide`），`servo_pose` 指定末端时按左、右顺序传两个字符串。新版 `arms().get_pose()` 默认读各侧活动 TCP，需法兰读数时显式传 `"left_eef", "right_eef"`；任一侧缺反馈返回 `NotReady`。详见[差异与迁移](./usage/testing/migration.md)。

### 修复

- 恢复双臂关节目标（`command_target`）优先采集控制器位置命令，断流超过 100 ms 不以反馈补帧。

## 1.2.0-beta.2

2026-12-31

### 新增

- [机器人系统运维](../robot-system/operations.md)新增 `fabot motion start [--with-deps]` 与 `fabot motion stop [--cascade]`。

### 修复

- [躯干](./reference/body.md)在全身控制（WBC）下执行 `move_joint` / `move_joint_path` 切换到 MOVEJ 后，到位时自动恢复被重置的原躯干模式。
- 运控接口按后端能力判断支持情况。

## 1.2.0-beta.1

2026-12-31

### 新增

- [临时场景](./reference/scenarios.md#enter)支持按实例申请和释放模块，[机载 VR 3.14](./reference/skills/vr_teleop.md)、[手柄遥操 1.3](./reference/skills/joystick_teleop.md)与[数据集录制 6.1](./reference/skills/dataset_record.md)均支持独立自动回收绑定（`State::temporary_bindings`）。首次安装自动关联默认场景。
- [帧对齐 2.1](./reference/skills/frame_align.md#framealignconfig)可手动选择通道、锚点与必选项。录制前检查相机绑定和通道选择。
- [全身运动](./reference/motion.md#move_joint_trajectory)新增具名关节轨迹和底座控制。补充控制器目标查询、驱动阻抗状态和夹爪物理位置接口。

### 变更与兼容性

- [手柄遥操 1.3](./reference/skills/joystick_teleop.md#start)保留无参 `start()`，新增 `start(*job.binding)` 与 `fabot::joystick_teleop::StartOptions` 请求体重载（替代 `fabot::types::Empty`）。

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
- **C++ ABI 破坏性变更**。`Robot::UnitStatus::pid` 从 `std::uint64_t` 改为 `std::int64_t`，默认值为 `-1`，可表示停机状态。新增 `std::optional<fabot::component::ConfigJsonValue> inex`。升级后须重新编译调用方。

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

- **破坏性变更**：[场景管理](./reference/scenarios.md) 移除内置模板，统一为 8 个方法。用 `list` 的 `include_activity` 和 `current` 的 `include_meta` 读取记录和元数据。用 `update` 保存，`remove` 删除，`activate` 的 `start` 选项替代 `manager.apply_and_start`，回执统一由 Manager 的 `result` 查询。
- [数据集录制](./reference/skills/dataset_record.md) 支持 SDK 和 VR 移动操作配方，[帧对齐](./reference/skills/frame_align.md) 新增平面速度样本。

### 新增

- 只读运动学服务：[`robot.kinematics()` / `robot.services().kinematics()`](./reference/services/kinematics.md)，支持 `compute_fk`、`compute_ik`、`get_motion_limits`、`check_collision`、`validate_trajectory` 与 L1 / L2 / L3 可信度判定。
- 模型快照与变更订阅：[`robot.services().urdf()`](./reference/services/urdf.md) 升级至 `0.2.0`，新增 `query_manifest`、`model_changed` 通道；`robot.urdf()` 新增 `info(UrdfOptions)`、按角色 `prefetch()`、`joint_positions()` 与磁盘缓存；事件新增 `robot.events().model_changed(callback)`；`UrdfInfo` 新增 `snapshot`、`model_id`、`source`、`execution_mode`、`consistency`、`config_digest`、`complete`。
- 坐标系矩阵/位姿双向转换：新增 `<fabot/frames.hpp>` 的 `fabot::frames::matrix_to_pose` 与 `pose_to_matrix`（也可经 `robot.frames()` 调用），校验规则与 Python 对齐。
- 数据集录制：[`robot.skills().dataset_record()`](./reference/skills/dataset_record.md) 新增 `delete_vr_episode`、`discard_current`、`read_frames` 与 `read_recording`；`SessionOptions` 新增 `sources_json`。
- 关节阻抗控制：`arm` / `arms` 的 `get_impedance` / `set_impedance` 扩展支持 iNex 双臂。

### 变更

- VR 遥操计时：预览、模拟与受监督真机统一使用主机到达时间，移除头显测时。
- 运控启动配置：[`robot.services().ocs2()`](./reference/services/ocs2.md) 的 `launch.vr_route` 新增 `Auto` 并成为默认值。
- 底盘导航前置条件：自研底盘的 `move_pose`、`move_pose_relative` 与 `move_station` 均要求 `AUTONOMOUS`，否则返回 `PreconditionFailed`。

### 历史开发线追记（1.2.0-dev.19）

### 新增

- 整机信息：`robot.info()` 返回 `RobotInfo`（`system_version`、能力槽位、铭牌、物料、接线、模型资源摘要）。
- 模型：`robot.urdf().load()` 按需加载当前 URDF（`xml` / `read_asset` / `export_to`）；清单与分块读取见 [`robot.services().urdf()`](./reference/services/urdf.md)。
- 坐标服务：[`robot.services().tf()`](./reference/services/tf.md)（查询、改边、工具、标定、动态流）。客户端 `robot.frames()` 仍在。
- 帧对齐：技能 [`robot.skills().frame_align()`](./reference/skills/frame_align.md)，以及客户端会话 `robot.align()`。
- 主机服务：[`robot.services().host()`](./reference/services/host.md)（诊断、运控设置暂存与应用）。
- 运控服务：[`robot.services().ocs2()`](./reference/services/ocs2.md) 按 launch 配置启动运控，默认硬件是 mock。
- 相机 launch 文件：独立服务句柄已不在 SDK 里。改用 [`robot.services().host().orbbec_launch_files()`](./reference/services/orbbec_sdk_ros2.md)。
- 策略：`robot.strategies().recovery_strategy()`（急停恢复相关配置）。
- 事件：`robot.events().reset_pressed()`，整机复位按钮长按。
- 单臂：`get_impedance` / `set_impedance`。`DISABLED` 回到位置控制；`LOW` 与 `HIGH` 都是关节阻抗拖拽，当前控制器读回都是 `HIGH`，且不改刚度。
- 升降柱：高度点 `get_height_points` / `save_height_point` / `delete_height_point` / `move_height_point`。`HeightPoint` 为 `name` 与 `height`（米）。`move_height_point` 只有请求体重载。
- 坐标系：新增 `set_default_tool`（空工具名表示法兰）与 `tree()`。
- 相机：`capture_compressed`（JPEG，`max_edge` / `jpeg_quality` / `reuse_ms`），以及 `color_compressed` / `depth_compressed` / `registered_depth_compressed` 三条通道。
- 连接：`Robot::connect`（与 `SdkApplication` 一起）和 `Robot::from_backend` 可传 `mock_slots`，按槽位混用真机与本地 Mock。`robot.is_mock_slot(slot_id)` 查询某槽是否在本地 Mock。
- 会话：`robot.events().sdk_connected()` / `robot.events().sdk_disconnected()`；`robot.manager().sdk_sessions()` 读在线客户端（含 `client_ip`）。
- 配置：`robot.configuration().motion()` 的 `plan` / `settings` / `stage` / `apply`，`robot.configuration().camera().orbbec_launch_files()`。
- 观测：`robot.services().obs_collector().query_metrics()` 与 `query_metrics_page()`。
- 错误：`ErrorDiagnostics` 增加 `description`（失败原因）与 `advice`（排查建议，跟语言）。

### 变更

- 整机快照：`robot.state()` 改为 `robot.status()`，返回 `RobotStatus`（含原运行态 `mode` / `health`，以及槽位状态袋）。
- 版本：`robot.version()` 去掉。系统版本读 `robot.info().system_version`；SDK 版本用 `fabot::Robot::sdk_version()`。
- 急停：`robot.estop().state()` 改为 `robot.estop().status()`。
- 日志历史：`robot.logs().history()` 改为 `robot.services().obs_collector().query_logs(...)`。
- 观测存储：`robot.obs().store()` 改为 `robot.services().obs_collector().get_store()`。
- 服务状态：句柄上的 `state()` 改名为 `status()`。
- 底盘：去掉 `get_stations` 别名，只保留 `get_station`。站点 id 改为 `std::string`。
- 关节读取：去掉 `get_joints` 别名，只用 `get_joint`（臂、双臂、躯干、头、全身、夹爪、灵巧手）。
- 双臂到位：`set_arrival_thresholds` 的姿态容差默认值改为 `0.635`。关节与位姿运动增加左右分侧容差。
- 全身运动：`move_joint` / `move_pose` 增加各链分侧容差。未参与本次运动的链，分侧容差不能大于 0。
- 面屏：去掉 `get_state` 别名，只保留 `get_status`。
- 语音语义：`voice_aiui.get_state()` 改为 `get_status()`。
- 相机与多相机同步：`capture` / `capture_synced` 增加 `rpc_timeout`。不传时，调用超时就是请求里的 `timeout_ms`（相机 8000，同步 5000）。
- 坐标系：`set_frame` / `set_tool` 的 `persist=true` 会写到已连接的机器人。
- 升降柱：Python 去掉 `get_enable` / `set_enable`。当前 C++ 公开头仍保留这两个方法。位置命令、`servo_height` 与回零都会自行完成故障恢复并使能。

### 兼容性

- 上述改名是破坏性变更。对照见 [从 1.1.0 文档迁到当前开发线](./usage/testing/migration.md#从-110-文档迁到当前开发线)。

2026-12-24 追记

### 新增

- 技能：[`robot.skills().joystick_teleop()`](./reference/skills/joystick_teleop.md)、[`robot.skills().vr_teleop()`](./reference/skills/vr_teleop.md)、[`robot.skills().dataset_record()`](./reference/skills/dataset_record.md)。
- 服务：[`robot.services().xrt()`](./reference/services/xrt.md)。
- 场景库：`robot.scenarios()`（`list` / `inventory` / `module_config` / `catalog` / `current` / `get_template` / `create_from_template` / `get` / `save` / `erase` / `preview` / `preview_system` / `preview_restore` / `apply` / `result`），见 [Robot 门面](./reference/robot.md#scenarios)。删除方法名是 `erase`，对应 Python 的 `delete`。
- 运动：`get_control_owner` / `get_active_stack` / `get_wbc_capabilities` / `set_home_joint_reference`，见 [运动 Motion](./reference/motion.md)。

### 删除

- 能力槽位 `teleop`（`robot.teleop()`）。`RobotFaults` 不再有 `teleop` 袋；`mock_slots` 也不再接受 `teleop`。手柄与 VR 遥操作改走上面的技能。旧页见 [teleop](./reference/teleop.md)。

### 变更

- 帧对齐技能：`get_views` 改为 `list_views`，`capture_aligned` 改为 `capture`，去掉 `get_snapshot`，新增 `read_streams`。见 [帧对齐](./reference/skills/frame_align.md)。
- 客户端会话 `robot.align()`：`capture_aligned` 改为 `capture`。见 [Robot 门面](./reference/robot.md#align)。
- 技能 Proxy 不再提供 `as_adapter`。能力槽位仍有。
- 升降柱：去掉 `set_height_zero`，以及此前仍保留的 `get_enable` / `set_enable`。见 [升降柱 Lift](./reference/lift.md)。

### 兼容性

- 删除 `teleop` 槽位、帧对齐改名、升降柱去掉使能与零点方法是破坏性变更。对照见 [从 1.1.0 文档迁到当前开发线](./usage/testing/migration.md#从-110-文档迁到当前开发线)。

## 1.2.0-dev.16

开发版

### 新增

- C++ SDK 首次建立独立的文档轨道，与 Python 文档逐路径对称。
- 参考区补齐 16 个能力模块页、诊断码、文本目录说明、技能与平台服务页。
- 示例区新增 21 页按能力组织的 C++ 示例。
- 概述、环境要求、连接、命令与长时操作、状态与故障、坐标系、配置、Mock、迁移等概念页提供 C++ 版本。

### 变更

- 运动类 Operation 只收 request 对象（`move_joint(JointMove)` 等），不展开为位置参数。
- 同步层失败抛 `std::runtime_error`，诊断码需经传输层 `Result` 获取。

### 兼容性

- 本版为开发版，不承诺与历史版本的行为兼容。
- 需 C++17 与 CMake ≥ 3.24；发行包按 amd64 / arm64 分别发布。

## 版本配套

C++ SDK 与 Python SDK、机器人系统使用同一套产品版本号。同版本组合是主要验证过的用法；混用版本请自行完整验证。版本号读法与两端核对方式见 [版本配套](../robot-system/compatibility.md)。
