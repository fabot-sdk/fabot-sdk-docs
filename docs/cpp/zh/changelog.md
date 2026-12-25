---
title: 更新日志
status: draft
owner: fabot-core
updated: 2026-12-25
---

# 更新日志

按版本倒序列出 C++ SDK 的对外可见变更。C++ 与 Python 同源同版本，版本内容主体相同；本页只列 C++ 侧可见的部分，完整的 SDK 变更见 [Python 更新日志](../python/changelog.md)。

## 1.2.0-dev

2026-12-16 · 当前开发线（站点版本 1.2.0-dev.19，尚未冻结）

2026-12-17 追记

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
