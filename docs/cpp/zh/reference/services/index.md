---
title: 技能、服务与类型化配置
status: draft
description: C++ SDK 的非槽位入口：robot.skills() 的技能 proxy、robot.strategies() 的策略、robot.services() 的服务句柄与启停、robot.environments() 的运行环境，以及 TypedConfiguration、RobotConfig 与 SlotBinding 的类型化配置读写。
owner: fabot-core
updated: 2026-12-24
---

# 技能、服务与类型化配置

除了槽位能力，`Robot` 还暴露四类非槽位入口与一套类型化配置。它们都同步调用，失败抛 `std::runtime_error`。

| 入口 | 数量 | 访问方式 | 头文件 |
|------|------|----------|--------|
| 技能 Skills | 2 | `robot.skills().<name>()` | `<fabot/skills.hpp>` |
| 策略 Strategies | 1 | `robot.strategies().<name>()` | `<fabot/strategies.hpp>` |
| 平台服务 Services | 8 | `robot.services().<name>()` | `<fabot/services.hpp>` |
| 运行环境 Environments | 1 | `robot.environments().<name>()` | `<fabot/environments.hpp>` |
| 类型化配置 | — | `robot.typed_configuration()` | `<fabot/robot_config.hpp>` |

## 技能

技能是跨多个能力组合出的高层语义单元。C++ 里每个技能是一个继承自对应能力 proxy 的类，因此既有能力侧的方法，也有自己的配置读写。

| 技能 | 访问器 | 配置类型 |
|------|--------|----------|
| `camera_sync` | `robot.skills().camera_sync()` | `fabot::skills::camera_sync::CameraSyncConfig` |
| `voice_aiui` | `robot.skills().voice_aiui()` | `fabot::skills::voice_aiui::VoiceAiuiConfig` |

```cpp
auto& sync = robot.skills().camera_sync();
const auto config = sync.get_config();     // 读当前配置
sync.set_config(config);                   // 整份写回
```

`CameraSync` 继承 `fabot::fabot_camera_sync::FabotCameraSyncProxy`，`VoiceAiui` 继承 `fabot::fabot_voice_aiui::FabotVoiceAiuiProxy`，能力侧方法直接在返回值上调。

:::note C++ 返回线协议类型
Python 的产品层会把 skill 的 `client_projection` 水合成友好结构；C++ 直接返回线协议类型（例如 `SyncedFrameSetWire`）。字段名以生成头为准。
:::

## 策略

| 策略 | 访问器 | 配置类型 |
|------|--------|----------|
| `recovery_strategy` | `robot.strategies().recovery_strategy()` | `fabot::strategies::recovery_strategy::RecoveryStrategyConfig` |

```cpp
auto& recovery = robot.strategies().recovery_strategy();
const auto cfg = recovery.get_config();
```

`RecoveryStrategy` 继承 `fabot::fabot_recovery_strategy::FabotRecoveryStrategyProxy`。配置域只有 `recovery`。主要入口是 `get_config()` / `set_config()` / `edit_config()`。`set_config` 返回 `void`。

| 成员 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `recovery.waist_power.mode` | `RecoveryWaistPowerMode` | `Auto` | `Auto` / `Can` / `Skip` |
| `recovery.waist_power.interface` | `string` | `""` | CAN 接口。空字符串表示自动读取 |
| `recovery.waist_power.probe_kind` | `RecoveryWaistPowerProbeKind` | `ReadSdo` | `ReadSdo` / `Passive` |
| `recovery.waist_power.node_ids` | `vector<double>` | `1.0, 2.0` | 参与检测的 CANopen 节点号 |
| `recovery.waist_power.timeout_ms` | `int64_t` | `10000` | 等到上电就绪的最长时间，毫秒 |
| `recovery.waist_power.settle_ms` | `int64_t` | `200` | 上电完成后的稳定等待，毫秒 |
| `recovery.ocs2.service_id` | `string` | `fabot_ocs2` | 要自愈的运控服务 id |
| `recovery.ocs2.restore_on_release` | `bool` | `true` | 急停松开且腰部上电就绪后，是否拉起已崩溃的运控 |
| `recovery.ocs2.ready_timeout_ms` | `int64_t` | `15000` | 拉起后等待就绪的最长时间，毫秒 |
| `recovery.hardware_estop.enabled` | `bool` | `true` | 是否把底盘硬件急停同步进平台急停锁存 |
| `recovery.hardware_estop.chassis_slot` | `string` | `chassis` | 发出硬件急停事件的底盘槽位 |
| `recovery.hardware_estop.source_id` | `string` | `fabot_recovery_strategy.hardware_estop` | 写入锁存的源。清除时只撤回这一源 |
| `recovery.hold_slots` | `vector<string>` | `body`、`left_arm`、`right_arm`、`arms`、`head`、`motion` | 恢复就绪前保持挂起的槽位 |

## 平台服务

服务是机器人侧的常驻进程。`host`、`obs_collector`、`ocs2`、`ros2`、`xrt` 可以启停。`tf` 与 `urdf` 只有业务方法。独立的 Orbbec 相机服务句柄已经不在 SDK 里，launch 文件见 [Orbbec 相机 launch 文件](./orbbec_sdk_ros2.md)。

| 服务 | 访问器 | 配置类型 | 说明 |
|------|--------|----------|------|
| `host` | `robot.services().host()` | `HostdConfig` | 主机诊断、运控设置暂存。配置没有域 |
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` | 落盘，以及 `query_logs` / `get_store` |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` | 按 `launch` 启动运控。默认硬件是 `MockComponents` |
| `xrt` | `robot.services().xrt()` | `XrtConfig` | 按需启停的头显接收服务，给 VR 技能的机载采集用 |
| Orbbec launch 文件 | `robot.services().host().orbbec_launch_files()` | — | 不再有独立相机服务句柄，见 [Orbbec 相机 launch 文件](./orbbec_sdk_ros2.md) |
| `ros2` | `robot.services().ros2()` | `Ros2Config` | ROS 2 图访问 |
| `tf` | `robot.services().tf()` | — | 机器人侧坐标服务，没有启停 |
| `urdf` | `robot.services().urdf()` | — | 模型清单与按范围读资源，没有启停 |

带进程控制的六个句柄共用：

| 方法 | 说明 |
|------|------|
| `start()` | 拉起进程，**不等待就绪** |
| `stop()` | 先排空硬依赖再停进程 |
| `restart()` | 等旧进程退出后拉起 |
| `status()` | `fabot::client::ServiceState` |
| `is_running()` | 是否在运行 |
| `get_config()` / `set_config(cfg)` | 类型化配置读写。`set_config` 返回 `void` |
| `edit_config(change)` | 在回调里改配置再写回 |

```cpp
auto& ros2 = robot.services().ros2();
if (!ros2.is_running()) {
    ros2.start();                  // 返回后进程可能还没就绪
}
const auto cfg = ros2.get_config();
std::cout << cfg.node.node_name << '\n';
```

:::warning start 只改期望，不等就绪
`start()` 返回成功只代表期望状态已改、进程已拉起。要等服务真正可用，读 `status()` 轮询，或调用该服务提供的业务方法自然阻塞。

`stop()` / `restart()` 先排空仍然 Active / Draining 的硬依赖消费者，这一步可能超过默认 `CallOptions` 超时；超时返回 `kServiceDrainTimeout`，此时进程仍在运行，不要当成已停止。
:::

`host`、`obs_collector`、`ros2`、`xrt` 分别继承对应代理。`host`、`obs_collector`、`ros2` 还有业务方法。`xrt` 没有业务命令，采集状态在 VR 技能上查询。`ocs2` 不继承代理。

## 运行环境

只读写配置，不控制进程。

| 环境 | 访问器 | 配置类型 |
|------|--------|----------|
| `ros2` | `robot.environments().ros2()` | `fabot::environments::ros2::Ros2EnvironmentConfig` |

```cpp
auto& env = robot.environments().ros2();
auto cfg = env.get_config();
// cfg 的唯一配置域是 communication（CommunicationConfig）
env.set_config(cfg);              // 影响下次启动的 ROS 2 进程
```

`Ros2EnvironmentConfig` 只声明了一个配置域 `communication`；`Ros2Config`（服务侧）只声明 `node`（`NodeConfig`）。字段形状以生成头为准。

## 类型化配置

整机配置走 `robot.configuration().get()` / `apply()`，返回并提交 `RobotConfig`。

```cpp
auto config = robot.configuration().get();
auto applied = robot.configuration().apply(config);
```

### 配置入口

| 方法 | 说明 |
|------|------|
| `get()` | 读当前状态为 `RobotConfig` |
| `apply(patch)` | 把 patch 里被碰过的绑定合并到当前状态，再以 CAS 提交 |

`apply` 默认等 10 秒（`config_apply_timeout`），因为它可能要等槽位迁移。

### RobotConfig

`RobotConfig` 为 23 个槽位各提供一个 `SlotBinding` 访问器，另有：

| 方法 | 说明 |
|------|------|
| `revision` | 从读到的状态带过来的修订号；未知时为 0 |
| `to_yaml()` | 渲染合并后的 `robot_config` 文档，未碰过的行原样保留 |
| `parse_yaml(text)` | 从文本解析成绑定；未知字段经 `to_yaml` 保留 |
| `domain_updates()` | 所有被碰过的绑定对应的配置域更新 |
| `set_skill_enabled(id, enabled)` | 改已有行的 `enabled` 字段，未知 id 抛错 |
| `set_service_enabled(id, enabled)` | 同上 |
| `set_strategy_enabled(id, enabled)` | 同上 |

### SlotBinding

| 方法 | 说明 |
|------|------|
| `bind(adapter_id, config_json, required, enabled, node_id)` | 把该槽位绑定到某个适配器，可选带类型化配置 JSON |
| `unbind()` | 解除绑定 |
| `touched()` | 本次是否被修改过 |
| `adapter_id()` / `config_json()` | 读取当前绑定值 |

```cpp
auto config = robot.typed_configuration().get();
config.left_arm().bind("fabot_arm", "{}", true, true, std::nullopt);
robot.typed_configuration().apply(config);
```

只有被 `bind` / `unbind` 碰过的行会被改写；其余行由服务端原样保留。

:::note 三张开关表的写入规则
`set_skill_enabled` / `set_service_enabled` / `set_strategy_enabled` 只改**已有行**的 `enabled`：`false` 总会写入，`true` 只在该行本来就有 `enabled` 时写入。未知 id 会拒绝，不会新增行。
:::

## 相关

- [Robot 门面](../robot.md)：这些入口在 `Robot` 上的位置
- [核心类型](../../usage/basics/commands-operations.md)：`Result` 与同步调用语义
- [与 Python 的差异](../../usage/testing/migration.md)：技能投影与配置入口的差别
- [配置管理](../../../python/examples/configuration.md)：配置模型的概念说明
- [平台服务管理](../../../python/usage/configuration/services.md)：服务的生命周期语义
