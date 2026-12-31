---
title: 平台服务概览
status: draft
description: C++ 平台服务参考区总览：robot.services() 服务句柄与进程启停、robot.strategies() 策略、robot.environments() 运行环境。
owner: fabot-core
updated: 2026-12-31
---

# 平台服务概览

除了槽位能力与技能（见 [技能概览](../skills/index.md)），`Robot` 还暴露三类平台入口。它们都同步调用，失败抛 `fabot::client::SdkError`（`std::runtime_error` 子类）。整机类型化配置 `robot.configuration()`（`RobotConfig` / `SlotBinding`）见 [整机配置 Configuration](../configuration.md)。

| 入口 | 数量 | 访问方式 | 头文件 |
|------|------|----------|--------|
| 平台服务 Services | 8 | `robot.services().<name>()` | `<fabot/services.hpp>` |
| 策略 Strategies | 1 | `robot.strategies().<name>()` | `<fabot/strategies.hpp>` |
| 运行环境 Environments | 1 | `robot.environments().<name>()` | `<fabot/environments.hpp>` |

## 平台服务

> 自 1.2.0-alpha.4 起 · 所有服务句柄均提供 `start()`、`stop()`、`restart()`、`status()` 和 `is_running()`。启停仍受依赖和联锁检查约束。

需要连同依赖启动时用 `start(true)`。确认下游影响后可用 `stop(true)` 级联停止。返回操作回执后检查最终结果。

| 服务 | 访问器 | 配置类型 | 说明 | 章节 |
|------|--------|----------|------|------|
| `host` | `robot.services().host()` | `HostdConfig` | 主机诊断、运控设置暂存。配置没有域 | [host.md](./host.md) |
| `ros2` | `robot.services().ros2()` | `Ros2Config` | ROS 2 图访问 | [ros2.md](./ros2.md) |
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` | 落盘，以及 `query_logs` / `get_store` | [obs_collector.md](./obs_collector.md) |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` | 按 `launch` 启动运控。默认硬件是 `MockComponents` | [ocs2.md](./ocs2.md) |
| `xrt` | `robot.services().xrt()` | `XrtConfig` | 按需启停的头显接收服务，给 VR 技能的机载采集用 | [xrt.md](./xrt.md) |
| `inex` | `robot.services().inex()` | `InexConfig` | 监测状态与本机配置 | [inex.md](./inex.md) |
| `media` | `robot.services().media()` | `MediaConfig` | 注册视频源，申请和释放视频流租约。 | [media.md](./media.md) |
| `mediamtx` | `robot.services().mediamtx()` | `MediamtxConfig` | 管理媒体转发进程。视频源与租约通过 media 句柄管理。 | [mediamtx.md](./mediamtx.md) |
| `rmw_zenohd` | `robot.services().rmw_zenohd()` | `RmwZenohdConfig` | 管理 ROS 2 的 Zenoh 路由进程。重启前检查依赖该路由的节点。 | [rmw_zenohd.md](./rmw_zenohd.md) |
| `time_sync` | `robot.services().time_sync()` | `TimeSyncConfig` | 查询时钟域、PTP 锁定状态、偏移与不确定度。 | [time_sync.md](./time_sync.md) |
| `vr_video` | `robot.services().vr_video()` | `VrVideoConfig` | 配置左右相机话题、监听地址和端口，管理 VR 视频进程。 | [vr_video.md](./vr_video.md) |
| `tf` | `robot.services().tf()` | `TfConfig` | 机器人侧坐标服务 | [tf.md](./tf.md) |
| `urdf` | `robot.services().urdf()` | `UrdfConfig` | 模型清单、按范围读资源与变更流 | [urdf.md](./urdf.md) |
| `kinematics` | `robot.services().kinematics()` | `KinematicsConfig` | 只读正逆运动学、限位、碰撞与轨迹预演 | [kinematics.md](./kinematics.md) |

[`robot.services().inex()`](./inex.md) 支持查询监测状态和读写本机 `runtime` 配置。启停规则随场景保存。仅在业务空闲、运控和监测均已停止且没有待生效配置时单独提交。

服务句柄的通用方法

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
| `recovery.ocs2.restore_on_release` | `bool` | `true` | 急停解除且上电就绪后自动恢复运控。受管真机硬件急停后，若关节反馈持续陈旧，允许重启一次运控服务 |
| `recovery.ocs2.ready_timeout_ms` | `int64_t` | `15000` | 拉起后等待就绪的最长时间，毫秒 |
| `recovery.hardware_estop.enabled` | `bool` | `true` | 是否把底盘硬件急停同步进平台急停锁存 |
| `recovery.hardware_estop.chassis_slot` | `string` | `chassis` | 发出硬件急停事件的底盘槽位 |
| `recovery.hardware_estop.source_id` | `string` | `fabot_recovery_strategy.hardware_estop` | 写入锁存的源。清除时只撤回这一源 |
| `recovery.hold_slots` | `vector<string>` | `body`、`left_arm`、`right_arm`、`arms`、`head`、`motion` | 恢复就绪前保持挂起的槽位 |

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

## 相关

- [Robot 入口](../robot.md)：这些入口在 `Robot` 上的位置
- [整机配置 Configuration](../configuration.md)：`robot.configuration()`、`RobotConfig` 与 `SlotBinding`
- [技能概览](../skills/index.md)：6 个高层技能入口与配置
- [核心类型](../../usage/basics/commands-operations.md)：`Result` 与同步调用语义
- [与 Python 的差异](../../usage/testing/migration.md)：技能投影与配置入口的差别
- [配置管理](../../examples/configuration.md)：配置模型的概念说明
- [平台服务管理](../../usage/configuration/services.md)：服务的生命周期语义
