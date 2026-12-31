---
title: 平台服务概览
status: draft
description: 平台服务参考区总览。入口 robot.services、robot.environments 与 robot.strategies.recovery_strategy。带进程控制的服务用 status() 读 ServiceState。
owner: fabot-core
updated: 2026-12-31
---

# 平台服务概览

## 模块概述

- 入口：`robot.services`（属性）、`robot.environments`（属性）、`robot.strategies.recovery_strategy`（属性）
> 自 1.2.0-alpha.4 起 · 所有服务句柄均提供 `start()`、`stop()`、`restart()`、`status()` 和 `is_running()`。启停仍受依赖和联锁检查约束。

需要连同依赖启动时用 `start(with_deps=True)`。确认下游影响后可用 `stop(cascade=True)` 级联停止。返回操作回执后检查最终结果。
- `ocs2` 只有启停和配置。`xrt` 只有启停、配置和接收进程退出事件，没有业务命令。`host`、`ros2`、`obs_collector`、`tf`、`urdf`、`kinematics` 另外公开业务方法。

| 属性 | service id | 句柄类型 | 配置类型 | 配置域 | 章节 |
|------|-----------|----------|----------|--------|------|
| `robot.services.host` | `fabot_hostd` | `HostdServiceHandle` | `HostdConfig` | （无） | [host.md](./host.md) |
| `robot.services.ros2` | `fabot_ros2` | `Ros2ServiceHandle` | `Ros2Config` | `node` | [ros2.md](./ros2.md) |
| `robot.services.obs_collector` | `fabot_obs_collector` | `ObsCollectorServiceHandle` | `ObsCollectorConfig` | `obs` | [obs_collector.md](./obs_collector.md) |
| `robot.services.ocs2` | `fabot_ocs2` | `Ocs2ServiceHandle` | `Ocs2Config` | `launch` | [ocs2.md](./ocs2.md) |
| `robot.services.xrt` | `fabot_xrt` | `XrtServiceHandle` | `XrtConfig` | `capture` | [xrt.md](./xrt.md) |
| `robot.services.inex` | `fabot_inex` | `InexServiceHandle` | `InexConfig` | `runtime` | [inex.md](./inex.md) |
| `robot.services.media` | `fabot_media` | `MediaServiceHandle` | `MediaConfig` | `media` | [media.md](./media.md) |
| `robot.services.mediamtx` | `fabot_mediamtx` | `MediamtxServiceHandle` | `MediamtxConfig` | — | [mediamtx.md](./mediamtx.md) |
| `robot.services.rmw_zenohd` | `fabot_rmw_zenohd` | `RmwZenohdServiceHandle` | `RmwZenohdConfig` | — | [rmw_zenohd.md](./rmw_zenohd.md) |
| `robot.services.time_sync` | `fabot_time_sync` | `TimeSyncServiceHandle` | `TimeSyncConfig` | `time_sync` | [time_sync.md](./time_sync.md) |
| `robot.services.vr_video` | `fabot_vr_video` | `VrVideoServiceHandle` | `VrVideoConfig` | `stream` | [vr_video.md](./vr_video.md) |
| `robot.services.host.orbbec_launch_files` | — | 主机服务方法 | `list[HostOrbbecLaunchFile]` | — | [orbbec_sdk_ros2.md](./orbbec_sdk_ros2.md) |
| `robot.services.tf` | `fabot_tf` | `TfServiceHandle` | `TfConfig` | `tf` | [tf.md](./tf.md) |
| `robot.services.urdf` | `fabot_urdf` | `UrdfServiceHandle` | `UrdfConfig` | `model` | [urdf.md](./urdf.md) |
| `robot.services.kinematics` | `fabot_kinematics` | `KinematicsServiceHandle` | `KinematicsConfig` | — | [kinematics.md](./kinematics.md) |
| `robot.environments.ros2` | `fabot_env_ros2` | `Ros2EnvironmentHandle` | `Ros2EnvironmentConfig` | `communication` | [ros2_environment.md](./ros2_environment.md) |

[`robot.services.inex`](./inex.md) 支持查询监测状态和读写本机 `runtime` 配置。启停规则随场景保存。仅在业务空闲、运控和监测均已停止且没有待生效配置时单独提交。

带进程控制的句柄有 `SERVICE_ID` / `CONFIG`。`host`、`ros2`、`obs_collector`、`xrt`、`tf`、`urdf`、`kinematics` 继承对应代理，因此还有 `events` / `health()` / `faults()`。`ocs2` 没有这层代理。

`ocs2` 按 `launch` 在下一次启动时拉起运控，默认 `hardware` 是 `mock_components`。`xrt` 是按需启停的头显接收服务，给 VR 技能的机载采集用，见 [xrt](./xrt.md)。相机 launch 文件用 `robot.services.host.orbbec_launch_files()`，见 [Orbbec 相机 launch 文件](./orbbec_sdk_ros2.md)。

服务语义见 [平台服务管理](../../usage/configuration/services.md)。

## API 总览

服务均可读取配置。没有配置域的句柄没有可写参数。

| 名字 | 类型 | 说明 |
|------|------|------|
| `start` / `stop` / `restart` | Command | 请求服务进入目标状态。这三个方法没有超时参数。 |
| `status` | Command | 读进程状态快照 `ServiceState`。 |
| `is_running` | Command | 是否运行中（等价 `status().is_running`）。 |
| `get_config` | Command | 读服务配置（强类型 dataclass）。 |
| `set_config` | Command | CAS 提交配置，冲突抛 `ConfigurationConflict`。 |
| `edit_config` | 上下文管理器 | 读—改—写，退出时只提交变化的配置域。 |

`host` 的 `HostdConfig` 没有配置域。其余域见上表。各服务的特有方法见对应章节。

## 方法

参数名与默认值以本节签名块为准。配置字段用下划线。命令返回对象的属性是驼峰，例如 `timestampUs`。

### start / stop / restart

请求服务进入目标状态，三个方法都返回 `None`。

```python
robot.services.<name>.start() -> None
robot.services.<name>.stop() -> None
robot.services.<name>.restart() -> None
```

控制调用是同步的：向平台下发期望状态，指令失败时抛 `FabotError`。进程状态迁移是异步的，调用返回后用 `status()` / `is_running()` 确认，或订阅 `robot.events.service_state_changed`。`start()` / `stop()` / `restart()` 没有超时参数。

:::warning
`stop()` / `restart()` 会影响依赖该服务的功能。`ros2` 重启期间所有经它访问的 ROS 2 图与动作都不可用；`obs_collector` 重启期间观测数据停止落盘。
:::

### status / is_running

```python
robot.services.<name>.status() -> ServiceState
robot.services.<name>.is_running() -> bool
```

**返回** `ServiceState`

| 字段 | 类型 | 说明 |
|------|------|------|
| `service_id` | `str` | 服务 id（如 `fabot_ros2`） |
| `desired` | `ServiceDesiredState` | 期望状态：`Unknown` / `Running` / `Stopped` |
| `state` | `ServiceRunState` | 观测状态：`Unknown` / `Starting` / `Ready` / `Stopping` / `Stopped` / `Failed` |
| `pid` | `int` | 进程号；未运行时为 `-1` |
| `restart_count` | `int` | 累计重启次数 |
| `source_instance_id` | `str` | 状态来源实例 id |

两个便捷属性：`is_running`（`state` 为 `Starting` 或 `Ready`）与 `is_ready`（`state` 为 `Ready`）。

平台没有该服务的行时，`status()` 返回 `service_id` 已填、其余为缺省值的快照，不会抛错。

### get_config / set_config / edit_config

```python
robot.services.<name>.get_config() -> <Config>
robot.services.<name>.set_config(config, *, only_domains=None) -> <Config>
robot.services.<name>.edit_config()  # 上下文管理器
```

**参数**（`set_config`）

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `config` | 该服务的配置 dataclass | （必填） | 目标配置 |
| `only_domains` | `set[str] \| None` | `None` | 只提交这些配置域；`None` 表示全部 |

`set_config()` 以 CAS 提交，成功后返回重新读取的配置；与服务当前状态冲突时抛 `ConfigurationConflict`。`edit_config()` 是最省事的写法：

```python
from fabot.errors import ConfigurationConflict

with robot.services.ros2.edit_config() as cfg:
    cfg.node.namespace = "/robot"
# 退出时只提交变化的域
```

等价的显式写法：

```python
cfg = robot.services.obs_collector.get_config()
cfg.obs.retention_days.log = 14       # 枚举字段接受字符串
try:
    cfg = robot.services.obs_collector.set_config(cfg)
except ConfigurationConflict:
    cfg = robot.services.obs_collector.get_config()   # 重读、合并后重试
```

各配置类都提供 `to_yaml()` / `from_yaml(text)` / `field_options()` / `field_help()` / `field_labels()`。枚举取值用 `field_options()` 读，不要硬编码候选列表。

## 通道

`ros2` 有 `messages()`，`tf` 有 `dynamic_stream()`，`urdf` 有 `model_changed()`。其余服务没有数据通道。

## 事件

**服务状态迁移**走整机事件 `robot.events.service_state_changed`，payload 字段为 `service_state`（`ServiceState`）：

```python
def on_service_state(event):
    st = event.service_state
    print(st.service_id, st.desired, st.state, st.is_running)

token = robot.events.service_state_changed.subscribe(on_service_state)
```

`host`、`ros2`、`obs_collector`、`xrt`、`tf`、`urdf`、`kinematics` 的 `events` 上有 `fault_changed` / `lifecycle_changed`。`xrt` 另外有接收进程退出事件 `arm_teleop_launch_exited`。`ocs2` 没有 `events`。

回调在 SDK I/O 线程执行，须保持轻量、禁止调用阻塞 API；禁止在回调内调用 `start()` 等阻塞 API。

## 异常

服务控制与查询失败抛 `FabotError` 子类：超时 `Timeout`、服务不存在 `NotFound`、参数非法 `InvalidArgument`、并发冲突 `ResourceConflict`；配置提交冲突抛 `ConfigurationConflict`。完整层次见 [错误处理](../../usage/diagnostics/errors.md)。

## 状态

带进程控制的服务用 `status()`（`ServiceState`，字段见上）。继承代理的句柄另有 `health()` 与 `lifecycle()`。`tf` 与 `urdf` 没有 `status()`。

各服务配置类的字段与默认值见对应章节。

## 资源

服务的 `start` / `stop` / `restart` 是平台控制命令，不占用能力资源。

| 服务 | 资源 | 策略 | 占用者 |
|------|------|------|--------|
| `ros2` | `goal` | `queue` | `send_goal` |
| `obs_collector` | — | — | 无 Operation |

## 策略

`robot.strategies` 与 `recovery_strategy` 都是属性，不是方法：

```python
recovery = robot.strategies.recovery_strategy
cfg = recovery.get_config()
```

`RecoveryStrategy` 就是 `FabotRecoveryStrategyProxy`。配置类型 `RecoveryStrategyConfig`，`STRATEGY_ID` 为 `fabot_recovery_strategy`，域只有 `recovery`。主要入口是 `get_config()` / `set_config(config)` / `edit_config()`。

`recovery` 的字段：

| 字段 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `waist_power.mode` | `auto` / `can` / `skip` | `auto` | 腰部电机上电探测模式 |
| `waist_power.interface` | `str` | `""` | CAN 接口名。空字符串表示自动读取 |
| `waist_power.probe_kind` | `read_sdo` / `passive` | `read_sdo` | 探测方式 |
| `waist_power.node_ids` | `list[float]` | `[1.0, 2.0]` | 参与检测的 CANopen 节点号 |
| `waist_power.timeout_ms` | `int` | `10000` | 等到上电就绪的最长时间，毫秒 |
| `waist_power.settle_ms` | `int` | `200` | 上电完成后的稳定等待，毫秒 |
| `ocs2.service_id` | `str` | `fabot_ocs2` | 要自愈的运控服务 id |
| `ocs2.restore_on_release` | `bool` | `True` | 急停解除且上电就绪后自动恢复运控。受管真机硬件急停后，若关节反馈持续陈旧，允许重启一次运控服务 |
| `ocs2.ready_timeout_ms` | `int` | `15000` | 拉起后等待就绪的最长时间，毫秒 |
| `hardware_estop.enabled` | `bool` | `True` | 是否把底盘硬件急停同步进平台急停锁存 |
| `hardware_estop.chassis_slot` | `str` | `chassis` | 发出硬件急停事件的底盘槽位 |
| `hardware_estop.source_id` | `str` | `fabot_recovery_strategy.hardware_estop` | 写入锁存的源。清除时只撤回这一源 |
| `hold_slots` | `list[str]` | `body`、`left_arm`、`right_arm`、`arms`、`head`、`motion` | 恢复就绪前保持挂起的槽位 |

枚举取值以 `RecoveryStrategyConfig.field_options()` 为准。

## 相关

- 服务概念、启停与配置注意事项：[平台服务管理](../../usage/configuration/services.md)
- 配置域读写与冲突重试：[配置管理](../../examples/configuration.md)
- 运行环境配置：[ros2_environment.md](./ros2_environment.md)
- 诊断码：[诊断码参考](../error-codes.md)
- Mock 下的服务行为：[Mock 测试](../../examples/mock.md)
