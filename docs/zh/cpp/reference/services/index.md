---
title: 技能、服务与类型化配置
status: draft
description: C++ SDK 的非槽位入口：robot.skills() 的技能 proxy、robot.strategies() 的策略、robot.services() 的服务句柄与启停、robot.environments() 的运行环境，以及 TypedConfiguration、RobotConfig 与 SlotBinding 的类型化配置读写。
owner: fabot-core
updated: 2026-12-09
---

# 技能、服务与类型化配置

除了槽位能力，`Robot` 还暴露四类非槽位入口与一套类型化配置。它们都同步调用，失败抛 `std::runtime_error`。

| 入口 | 数量 | 访问方式 | 头文件 |
|------|------|----------|--------|
| 技能 Skills | 2 | `robot.skills().<name>()` | `<fabot/skills.hpp>` |
| 策略 Strategies | 1 | `robot.strategies().<name>()` | `<fabot/strategies.hpp>` |
| 平台服务 Services | 4 | `robot.services().<name>()` | `<fabot/services.hpp>` |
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

`RecoveryStrategy` 继承 `fabot::fabot_recovery_strategy::FabotRecoveryStrategyProxy`。

## 平台服务

服务是机器人侧的常驻进程。C++ 句柄提供启停、状态查询与配置读写。

| 服务 | 访问器 | 配置类型 |
|------|--------|----------|
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` |
| `orbbec_sdk_ros2` | `robot.services().orbbec_sdk_ros2()` | `OrbbecSdkRos2Config` |
| `ros2` | `robot.services().ros2()` | `Ros2Config` |

四个句柄的统一方法：

| 方法 | 说明 |
|------|------|
| `start()` | 拉起进程，**不等待就绪** |
| `stop()` | 先排空硬依赖再停进程 |
| `restart()` | 等旧进程退出后拉起 |
| `state()` | `fabot::client::ServiceState` |
| `is_running()` | 是否在运行 |
| `get_config()` / `set_config(cfg)` | 类型化配置读写 |

```cpp
auto& ros2 = robot.services().ros2();
if (!ros2.is_running()) {
    ros2.start();                  // 返回后进程可能还没就绪
}
const auto cfg = ros2.get_config();
std::cout << cfg.node.node_name << '\n';
```

:::warning start 只改期望，不等就绪
`start()` 返回成功只代表期望状态已改、进程已拉起。要等服务真正可用，读 `state()` 轮询，或调用该服务提供的业务方法自然阻塞。

`stop()` / `restart()` 先排空仍然 Active / Draining 的硬依赖消费者，这一步可能超过默认 `CallOptions` 超时；超时返回 `kServiceDrainTimeout`，此时进程仍在运行，不要当成已停止。
:::

`Ros2ServiceHandle` 额外继承 `fabot::fabot_ros2::FabotRos2Proxy`，因此还有 ROS 2 图访问等业务方法。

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

`robot.configuration()` 是无类型入口（YAML 文本进出）；`robot.typed_configuration()` 强类型。

```cpp
auto config = robot.typed_configuration().get();   // RobotConfig
config.head().bind("fabot_voice", R"({"node":{"node_name":"fabot_ros2"}})", true, true, std::nullopt);
auto applied = robot.typed_configuration().apply(config);   // 只提交被碰过的行
```

### TypedConfiguration

| 方法 | 说明 |
|------|------|
| `get()` | 读当前状态为 `RobotConfig` |
| `apply(patch)` | 把 patch 里被碰过的绑定合并到当前状态，再以 CAS 提交 |

`apply` 默认等 10 秒（`config_apply_timeout`），因为它可能要等槽位迁移。

### RobotConfig

`RobotConfig` 为 24 个槽位各提供一个 `SlotBinding` 访问器，另有：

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
