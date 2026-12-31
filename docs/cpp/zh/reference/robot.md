---
title: Robot 入口
status: draft
description: fabot::Robot 的完整接口：connect 重载（含按槽位混用 Mock）、from_backend 与 mock、23 个槽位访问器、急停 / 日志 / 指标 / 事件 / 配置 / 连接入口，以及 status、info、故障、模型、帧对齐、场景库、监督单元、自检与 wait_ready。
owner: fabot-core
updated: 2026-12-31
---

# Robot 入口

`fabot::Robot` 是 C++ SDK 的产品入口，对应 Python 的 `fabot.Robot`。它可移动、不可拷贝，定义在 `<fabot/robot.hpp>`。

```cpp
#include <fabot/robot.hpp>

auto future = fabot::Robot::connect("127.0.0.1", 7557);
auto result = future.get();
if (!result) {
    return 1;
}
auto robot = std::move(result.value());
robot.wait_ready();
// ...
robot.close();
```

## API 总览

| 名字 | 类型 | 说明 |
|------|------|------|
| `connect(config, options)` | 静态，`Future<Robot>` | 用 `ClientConfig` 连接 |
| `connect(ip, port, options)` | 静态，`Future<Robot>` | 用地址与端口连接 |
| `connect(config, options, application, mock_slots)` | 静态，`Future<MockRobot>` | 按槽位混用本地 Mock，见下文 |
| `connect(ip, port, options, application, mock_slots)` | 静态，`Future<MockRobot>` | 同上，显式地址 |
| `from_backend(backend, options)` | 静态，`Robot` | 用自定义后端构造，同步 |
| `from_backend(backend, options, mock_slots)` | 静态，`MockRobot` | 自定义后端上按槽位混用 |
| `mock()` | 静态，`MockRobot` | 离线 Mock，不打开传输，见 [Mock](../examples/mock.md) |
| `is_mock_slot(slot_id)` | `bool` | 该槽位是否走本地 Mock |
| `sdk_version()` | 静态，`std::string` | SDK 版本，对应 Python 的 `Robot.sdk_version` |
| `<slot>()` | 23 个槽位访问器 | 返回对应 Proxy 引用，见下表 |
| `estop()` / `logs()` / `metrics()` / `events()` / `manager()` | 整机域入口 | 见 [域入口](#域入口) |
| `configuration()` / `connection()` | 配置与连接 | `configuration().get()` / `apply()`，见 [域入口](#域入口) |
| `services()` / `environments()` / `skills()` / `strategies()` | 平台入口 | 见 [技能概览](./skills/index.md) 与 [平台服务概览](./services/index.md) · [`robot.services().inex()`](./services/inex.md)、[`media`](./services/media.md)、[`mediamtx`](./services/mediamtx.md)、[`rmw_zenohd`](./services/rmw_zenohd.md)、[`time_sync`](./services/time_sync.md)、[`vr_video`](./services/vr_video.md) |
| `frames()` | 坐标系 | 返回 `fabot::FrameSystem&`，见 [坐标系](./frames.md) |
| `urdf()` | 模型 | 返回 `UrdfClient`，见 [域入口](#urdf) |
| `kinematics()` | 运动学 | 返回 `services().kinematics()`，只读 FK/IK 与轨迹预演，见 [运动学服务](./services/kinematics.md) |
| `scenarios()` | 场景库 | 返回 `Robot::Scenarios`，见 [域入口](#scenarios) |
| `status()` | Command | 运行态加部分槽位状态袋，`RobotStatus` |
| `info(timeout)` | Command | `RobotInfo`，系统版本在 `system_version` |
| `faults()` | Command | 按槽位聚合的故障 `RobotFaults` |
| `freeze(reason, code, source, attrs)` | Command | 冻结观测侧的飞行记录器 |
| `ping(payload, count, timeout)` | Command | 运行库往返时延，默认 1000 ms |
| `self_check(timeout)` | Command | 按顺序对每个可用槽跑 IBIT |
| `has_adapter(slot_id)` | Command | 该槽位是否已放置且适配器 id 非空 |
| `wait_ready(slots)` | Command | 等已启用、必需且已绑定的槽位就绪 |
| `close()` | — | 关闭订阅与传输 |

### 按槽位混用 Mock

带 `MockSlots`（`std::vector<std::string>`）的重载返回 `MockRobot`。`from_config` 与 `from_endpoint` 没有这个参数，返回的仍是 `Future<Robot>`。`SdkApplication` 可以传 `{}`。

```cpp
[[nodiscard]] static fabot::client::Future<MockRobot> connect(
    fabot::client::ClientConfig config,
    fabot::client::ClientOptions options,
    fabot::client::SdkApplication application,
    MockSlots mock_slots);
[[nodiscard]] static fabot::client::Future<MockRobot> connect(
    std::string ip, std::uint16_t port,
    fabot::client::ClientOptions options,
    fabot::client::SdkApplication application,
    MockSlots mock_slots);
[[nodiscard]] static MockRobot from_backend(
    std::shared_ptr<fabot::client::ClientBackend> backend,
    fabot::client::ClientOptions options,
    MockSlots mock_slots);
[[nodiscard]] bool is_mock_slot(std::string_view slot_id) const noexcept;
```

向量里的 id 必须是已知槽位，否则抛 `std::invalid_argument`（`unknown mock slot: ...`）。空向量也返回 `MockRobot`，此时没有任何槽位被标成 Mock。

列出的槽位只走本地 Mock 回调。其余槽位、技能以及 `info()` 这类整机查询仍走真机连接。`MockRobot` 的槽位访问器都返回 Mock proxy；只有列出的槽位接受 `on_*`。`is_mock_slot(slot_id)` 对列出的槽位返回 `true`。在未列出的槽位上调用 `on_*` 抛 `std::logic_error`，消息为 `mock hooks require Robot::mock() or a selected mock slot`。列出的槽位在注册钩子之前调用，抛 `fabot::client::SdkError`，消息含 `is not stubbed`。`Robot::mock()` 上未设置的钩子仍返回默认构造值。

```cpp
auto future = fabot::Robot::connect(
    "127.0.0.1", 7557, {}, {}, fabot::MockSlots{"right_gripper"});
auto result = future.get();
if (!result) {
    return 1;
}
auto robot = std::move(result.value());
robot.right_gripper().on_get_opening([] { return 0.25; });
const auto mocked = robot.right_gripper().get_opening();
const auto live = robot.left_gripper().get_opening();
```

钩子写法见 [Mock](../usage/testing/mock.md)。

## 槽位访问器

全部同步、返回引用。同一能力装在多个槽位时，每个访问器返回独立实例。

| 模块 | 访问器 | 返回类型 |
|------|--------|----------|
| 躯干 | `body()` | `fabot::body::BodyProxy&` |
| 机械臂 | `left_arm()` / `right_arm()` | `fabot::arm::ArmProxy&` |
| 灵巧手 | `left_hand()` / `right_hand()` | `fabot::hand::HandProxy&` |
| 夹爪 | `left_gripper()` / `right_gripper()` | `fabot::gripper::GripperProxy&` |
| 头部 | `head()` | `fabot::head::HeadProxy&` |
| 底盘 | `chassis()` | `fabot::chassis::ChassisProxy&` |
| 电源 | `power_1()` / `power_2()` | `fabot::power::PowerProxy&` |
| IO | `io()` | `fabot::io::IoProxy&` |
| 运动 | `motion()` | `fabot::motion::MotionProxy&` |
| 双臂 | `arms()` | `fabot::arms::ArmsProxy&` |
| 相机 | `head_camera()` / `chest_camera()` / `waist_camera()` / `left_wrist_camera()` / `right_wrist_camera()` | `fabot::camera::CameraProxy&` |
| 面屏 | `screen()` | `fabot::screen::ScreenProxy&` |
| 灯效 | `light()` | `fabot::light::LightProxy&` |
| 语音 | `voice()` | `fabot::voice::VoiceProxy&` |
| 升降柱 | `lift()` | `fabot::lift::LiftProxy&` |

:::warning 访问器一碰就解析
与 Python 不同，C++ 的槽位访问器在取用时就会解析槽位。判断某能力在不在，先问 `has_adapter("voice")`，不要靠「访问了不报错」来判断。未知槽位返回 false。
:::

## 域入口

### estop

| 方法 | 说明 |
|------|------|
| `engage(reason, source)` | 登记该来源的急停，返回 `EstopState` |
| `release(reason, source)` | 撤回同一来源；还有其它来源时锁存仍为 true |
| `status()` | 当前 `EstopState` |
| `is_asserted()` | 锁存是否按下 |

急停按来源分账：`release` 撤回的是你给出的那个 `source`，空 `source` 与具名来源是两条独立记录。`active_sources` 列出仍按下的来源。

### logs

| 方法 | 说明 |
|------|------|
| `subscribe(callback, min_level, slot)` | 实时日志。回调收到 `Result<fabot::client::LogRecord>`；`min_level` 默认 `LogLevel::Info`，`slot` 默认空 |
| `emit(...)` | 上报 `LogRecord`、一批记录或一条消息 |
| `debug` / `info` / `warn` / `error(message, action)` | 按级别上报，`action` 默认 `"custom"` |
| `freeze(reason, code, source, attrs)` | 同 `Robot::freeze`。`code` 默认 `0`，`source` 与 `attrs` 默认为空 |

历史日志不在 `logs()` 上。用 `robot.services().obs_collector().query_logs(unit, slot, min_level, limit, timeout)`，默认 `""` / `""` / `""` / `200` / `10000ms`，返回 `std::vector<std::unique_ptr<fabot::telemetry::LogRecord>>`。同一查询也可以传 `fabot::obs_collector::LogQuery`（`unit` / `slot` / `min_level` / `limit`），返回 `LogHistory`。`min_level` 是字符串。见 [日志、指标与可观测性](../usage/diagnostics/observability.md)。

### metrics

| 方法 | 说明 |
|------|------|
| `subscribe(callback, name, unit)` | 订阅指标流 |
| `snapshot()` | SDK 自身计数快照 `SdkMetricSnapshot` |
| `records()` | 把快照投影成 `MetricRecord` 列表 |
| `emit(...)` / `gauge` / `counter` / `histogram` | 上报自定义指标 |

### events

| 方法 | 说明 |
|------|------|
| `subscribe(callback, name, slot)` | 订阅整条事件总线，可按名字或槽位收窄 |
| `emit(event)` / `emit(name, attrs, slot, capability_id, level, code, duration_ms)` | 发布自定义事件 |
| `estop_changed()` | `fabot.estop.changed` |
| `robot_state_changed()` | `fabot.robot.state_changed` |
| `registry_changed()` | `fabot.registry.changed` |
| `config_changed()` | `fabot.config.changed` |
| `operation_changed()` | `fabot.operation.changed` |
| `workload_changed()` | `fabot.workload.changed` |
| `service_state_changed()` | `fabot.service.state_changed` |
| `faults_changed()` | `fabot.faults.changed` |
| `reset_pressed()` | `fabot.reset.pressed`，整机复位按钮长按 |
| `sdk_connected()` | `fabot.sdk.connected` |
| `sdk_disconnected()` | `fabot.sdk.disconnected` |
| `model_changed(callback)` | 订阅 `fabot_urdf.model_changed` 通道，回调收到 `Result<urdf_service::ModelChanged>` |

上面从 `estop_changed()` 起的入口返回类型化事件流，各自有 `subscribe(callback)`，回调收到 `Result<TypedEvent>`。`reset_pressed()` 的事件是 `fabot::client::ResetPressedEvent`：`header` 加上 `reset_pressed.chip`（`std::string`）和 `reset_pressed.line`（`std::uint32_t`）。

`sdk_connected()` 的回调收到 `Result<fabot::client::SdkConnectedEvent>`，载荷在 `sdk_connected` 上。`SdkConnected` 含身份字段，另有 `manager_instance_id`（`std::string`）与 `revision`（`std::uint64_t`）。`sdk_disconnected()` 的载荷是 `SdkDisconnected`：在前者之上再加 `reason`（`std::string`）、`last_seen_at_us`（`std::uint64_t`）与 `duration_ms`（`std::uint64_t`）。身份字段与 `sdk_sessions()` 的会话行相同，见 [manager](#manager)。

### strategies

`strategies().recovery_strategy()` 返回恢复策略句柄。这里只写访问方式，见 [平台服务概览](./services/index.md)。

### urdf

`urdf()` 返回 `UrdfClient`。`info(UrdfOptions)` 只读模型清单（`UrdfManifest`）；`load(UrdfOptions)` 固定模型快照并加载 XML（支持 `source`、磁盘缓存 `cache_dir`、`cache_bytes`、`max_bytes`、`timeout`、`cancel` 共享原子标志与 `prefetch_roles`），返回继承自 `UrdfManifest` 的 `UrdfModel`，提供 `xml`、`asset_paths`、`read_asset(uri)`、`prefetch(roles, max_concurrency)`、`joint_positions(slot, positions)`（展开最多 8 级 mimic）与 `export_to(directory)`。变更通知请调用 `robot.events().model_changed(callback)`。底层服务见 [模型服务 Urdf](./services/urdf.md)。

### kinematics

`kinematics()` 返回 `services().kinematics()` 引用，提供只读正逆运动学、限位、碰撞与轨迹预演（`compute_fk`、`compute_ik`、`get_motion_limits`、`check_collision`、`validate_trajectory`），不请求控制锁，详见 [运动学服务 Kinematics](./services/kinematics.md)。

### scenarios

通过 [场景管理](./scenarios.md) 查询（`list`、`current`、`get`）、编辑（`create`、`update`、`remove`）和切换部署（`activate`、`restore`）。需要非 Mock 连接。

### manager

业务和模块控制见 [workload 与 modules](./manager.md#workload)。整机事件新增 `operation_changed` 和 `workload_changed`，分别通知操作进度与业务状态变化。

`manager()` 返回 `Robot::Manager`，提供监督摘要（`snapshot`）、在线 SDK 会话（`sdk_sessions`）、返回 `Result<T>` 的单单元控制（`status` / `start` / `stop` / `restart` / `reload` / `reprobe`）以及整机部署启停（`runtime` / `start` / `stop` / `restart` / `result`）。完整方法与结构体定义见 [监督与部署 Manager](./manager.md)。

观测存储快照不在 `Robot` 上，用 `robot.services().obs_collector().get_store(timeout = 10000ms)`，返回 `fabot::obs_collector::ObsStore`。字段见 [日志、指标与可观测性](../usage/diagnostics/observability.md)。

### configuration

`configuration()` 返回 `Robot::Configuration`，提供基于 `revision` 乐观锁（CAS）的 `get()` / `apply(patch)`（`RobotConfig` / `SlotBinding` 及技能/服务/策略开关），以及直接转发至主机服务的 `configuration().motion()`（`plan` / `settings` / `stage` / `apply`）与 `configuration().camera()`（`orbbec_launch_files`）。完整接口与类型定义见 [整机配置 Configuration](./configuration.md)。

### connection

| 方法 | 说明 |
|------|------|
| `is_connected()` | 是否已连接 |
| `connected()` | 同上的别名 |
| `subscribe(callback)` | 连接状态变化，回调收到 `ConnectionState` |

## 整机查询

| 方法 | 返回 | 说明 |
|------|------|------|
| `status()` | `RobotStatus` | 继承 `fabot::client::RobotState`（`mode` / `health` / `root_causes` / `domains`，以及 `is_running()` 等），并带 `slots` 与 `entries` |
| `info(timeout = {})` | `RobotInfo` | `system_version` 是机器人系统版本；另有 `capabilities` / `nameplate` / `bom` / `wiring` / `urdf` / `xacro` / `mesh`，后几项为 `std::optional` |
| `faults()` | `RobotFaults` | 按槽位聚合的故障 |
| `ping(...)` | `PingReport` | 往返时延统计（min / max / mean / p50 / p99） |
| `self_check(timeout)` | `RobotSelfCheck` | 按规格顺序对可用槽各跑一次 IBIT |
| `has_adapter(slot_id)` | `bool` | 只看已放置且适配器非空 |
| `wait_ready(slots)` | `void` | 显式给 `slots` 时只等这些 |
| `close()` | `void` | 关订阅、归零代理、通知连接状态并关闭传输 |

`slots` 是 `SlotStatuses`：`generation` / `revision`，以及可空的 `power_1` / `power_2` / `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` / `screen` / `voice` / `lift`。`entries` 是 `std::vector<fabot::client::RobotStatusEntry>`，每行有 `slot_id` / `capability_id` / `status`。运行态的 `revision` 在 `RobotStatus` 自身上，状态袋文档的修订号在 `slots.revision`。

`RobotInfo::capabilities` 的值是 `CapabilityInfo`（`type` 与 `identity`）。`Nameplate` 必有 `version` / `id` / `manufacturer` / `model` / `serial`，其余铭牌字段为 `std::optional`。`UrdfInfo` 含 `path`（可空）、`hash`、`snapshot`、`model_id`、`source`、`execution_mode`、`consistency`、`config_digest`、`complete`；`XacroInfo` 是 `path`；`MeshInfo` 是 `dirs`。

```cpp
const auto status = robot.status();
if (status.is_estopped()) {
    // status.mode / status.health / status.root_causes
}
if (status.slots.power_1) {
    // status.slots.power_1->energy
}
std::cout << robot.info().system_version << ' '
          << fabot::Robot::sdk_version() << '\n';
```

字段细节见 [核心类型与枚举](./types.md)。

:::note has_adapter 不等于可用
`has_adapter` 不看 `enabled` / `required`，也不看生命周期。要判断能不能用，读 `proxy.health().is_usable`——它要求生命周期为 `Active` 且健康为 `Normal` 或 `Degraded`。
:::

## 相关

- [整机配置 Configuration](./configuration.md)：`RobotConfig` / `SlotBinding` 与运控/相机转发入口
- [场景管理 Scenarios](./scenarios.md)：版本化场景库与两阶段确认部署
- [监督与部署 Manager](./manager.md)：监督摘要、在线会话与单单元/整机启停
- [核心类型](../usage/basics/commands-operations.md)：`Result`、Operation、Channel 与超时
- [核心类型与枚举](./types.md)：`RobotState`、`RobotStatus`、`RobotFaults` 的字段
- [坐标系](./frames.md)：`frames()` 的方法
- [平台服务管理](../usage/configuration/services.md)：`services()` / `skills()` / `strategies()`
