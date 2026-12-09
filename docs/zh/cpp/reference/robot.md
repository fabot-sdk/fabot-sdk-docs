---
title: Robot 门面
status: draft
description: fabot::Robot 的完整接口：两个 connect 重载、from_backend 与 mock、24 个槽位访问器、急停 / 日志 / 指标 / 事件 / 配置 / 连接入口，以及整机状态、状态袋、故障、自检与 wait_ready。
owner: fabot-core
updated: 2026-12-09
---

# Robot 门面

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
| `from_backend(backend, options)` | 静态，`Robot` | 用自定义后端构造，同步 |
| `mock()` | 静态，`MockRobot` | 离线 Mock，不打开传输，见 [Mock](../examples/mock.md) |
| `sdk_version()` | 静态，`std::string` | 读 `<fabot/version.hpp>` 的产品版本 |
| `<slot>()` | 24 个槽位访问器 | 返回对应 Proxy 引用，见下表 |
| `estop()` / `logs()` / `metrics()` / `obs()` / `events()` | 整机域入口 | 见 [域入口](#域入口) |
| `configuration()` / `typed_configuration()` / `connection()` | 配置与连接 | 见 [域入口](#域入口) |
| `services()` / `environments()` / `skills()` / `strategies()` | 平台入口 | 见 [技能、服务与类型化配置](../usage/configuration/services.md) |
| `frames()` | 坐标系 | 返回 `fabot::client::FrameSystem&`，见 [坐标系](./frames.md) |
| `state()` | Command | 整机状态 `RobotState` |
| `status()` | Command | 整机聚合状态袋 `RobotStatus` |
| `faults()` | Command | 按槽位聚合的故障 `RobotFaults` |
| `version()` | Command | 机器人端平台版本 |
| `freeze(reason, code, source, attrs)` | Command | 冻结观测侧的飞行记录器 |
| `ping(payload, count, timeout)` | Command | 运行库往返时延，默认 1000 ms |
| `self_check(timeout)` | Command | 按顺序对每个可用槽跑 IBIT |
| `has_adapter(slot_id)` | Command | 该槽位是否已放置且适配器 id 非空 |
| `wait_ready(slots)` | Command | 等已启用、必需且已绑定的槽位就绪 |
| `close()` | — | 关闭订阅与传输 |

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
| 遥操作 | `teleop()` | `fabot::teleop::TeleopProxy&` |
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
| `state()` | 当前 `EstopState` |
| `is_asserted()` | 锁存是否按下 |

急停按来源分账：`release` 撤回的是你给出的那个 `source`，空 `source` 与具名来源是两条独立记录。`active_sources` 列出仍按下的来源。

### logs

| 方法 | 说明 |
|------|------|
| `subscribe(callback, min_level, slot)` | 实时日志，`min_level` 是包含下限，默认 `Info` |
| `history(min_level, slot, unit, limit)` | 向观测采集器取持久化日志尾部，`limit` 默认 200 |
| `emit(...)` | 上报 `LogRecord`、一批记录或一条消息 |
| `debug` / `info` / `warn` / `error(message, action)` | 按级别上报，`action` 默认 `"custom"` |
| `freeze(reason, code, source, attrs)` | 同 `Robot::freeze` |

### metrics

| 方法 | 说明 |
|------|------|
| `subscribe(callback, name, unit)` | 订阅指标流 |
| `snapshot()` | SDK 自身计数快照 `SdkMetricSnapshot` |
| `records()` | 把快照投影成 `MetricRecord` 列表 |
| `emit(...)` / `gauge` / `counter` / `histogram` | 上报自定义指标 |

### obs

| 方法 | 说明 |
|------|------|
| `store(timeout)` | 读观测采集器的落盘状态：配额、目录占用、冻结文件清单 |

只读；采集器不在跑时该查询会超时。

### events

| 方法 | 说明 |
|------|------|
| `subscribe(callback, name, slot)` | 订阅整条事件总线，可按名字或槽位收窄 |
| `emit(event)` / `emit(name, attrs, slot, capability_id, level, code, duration_ms)` | 发布自定义事件 |
| `estop_changed()` | `fabot.estop.changed` |
| `robot_state_changed()` | `fabot.robot.state_changed` |
| `registry_changed()` | `fabot.registry.changed` |
| `config_changed()` | `fabot.config.changed` |
| `service_state_changed()` | `fabot.service.state_changed` |
| `faults_changed()` | `fabot.faults.changed` |

后六个返回类型化事件流对象，各自有 `subscribe(callback)`，回调收到 `Result<TypedEvent>`。

### configuration

| 方法 | 说明 |
|------|------|
| `get_config()` | 读整机配置，返回 `ConfigState` |
| `apply_config(expected_revision, config)` | 以 CAS 提交；revision 不匹配时失败 |

无类型入口，直接收发 YAML 文本。要用强类型配置见 [技能、服务与类型化配置](../usage/configuration/services.md)。

### connection

| 方法 | 说明 |
|------|------|
| `is_connected()` | 是否已连接 |
| `connected()` | 同上的别名 |
| `subscribe(callback)` | 连接状态变化，回调收到 `ConnectionState` |

## 整机查询

| 方法 | 返回 | 说明 |
|------|------|------|
| `state()` | `fabot::client::RobotState` | `mode` / `health` 双轴 + `root_causes` / `domains` |
| `status()` | `RobotStatus` | 电源、5 路相机、面屏、语音、升降柱的状态袋聚合 |
| `faults()` | `RobotFaults` | 按槽位聚合的故障 |
| `version()` | `std::string` | 机器人端平台版本 |
| `ping(...)` | `PingReport` | 往返时延统计（min / max / mean / p50 / p99） |
| `self_check(timeout)` | `RobotSelfCheck` | 按规格顺序对可用槽各跑一次 IBIT |
| `has_adapter(slot_id)` | `bool` | 只看已放置且适配器非空 |
| `wait_ready(slots)` | `void` | 显式给 `slots` 时只等这些 |
| `close()` | `void` | 关订阅、归零代理、通知连接状态并关闭传输 |

字段细节见 [核心类型与枚举](./types.md)。

:::note has_adapter 不等于可用
`has_adapter` 不看 `enabled` / `required`，也不看生命周期。要判断能不能用，读 `proxy.health().is_usable`——它要求生命周期为 `Active` 且健康为 `Normal` 或 `Degraded`。
:::

## 相关

- [核心类型](../usage/basics/commands-operations.md)：`Result`、Operation、Channel 与超时
- [核心类型与枚举](./types.md)：`RobotState`、`RobotStatus`、`RobotFaults` 的字段
- [坐标系](./frames.md)：`frames()` 的方法
- [技能、服务与类型化配置](../usage/configuration/services.md)：`services()` / `skills()` / `typed_configuration()`
