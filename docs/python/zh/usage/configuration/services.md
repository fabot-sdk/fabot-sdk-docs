---
title: 平台服务管理
status: draft
owner: fabot-core
updated: 2026-12-31
---

# 平台服务管理

> 自 1.2.0-alpha.4 起 · 所有服务句柄均提供 `start()`、`stop()`、`restart()`、`status()` 和 `is_running()`。启停仍受依赖和联锁检查约束。

需要连同依赖启动时用 `start(with_deps=True)`。确认下游影响后可用 `stop(cascade=True)` 级联停止。返回操作回执后检查最终结果。

## 入口与服务列表

`robot.services` 是属性。带进程控制的句柄有 `SERVICE_ID` 与 `CONFIG`。

| 属性 | service id | 句柄类型 | 配置类型 |
|------|-----------|----------|----------|
| `robot.services.host` | `fabot_hostd` | `HostdServiceHandle` | `HostdConfig` |
| `robot.services.ros2` | `fabot_ros2` | `Ros2ServiceHandle` | `Ros2Config` |
| `robot.services.obs_collector` | `fabot_obs_collector` | `ObsCollectorServiceHandle` | `ObsCollectorConfig` |
| `robot.services.ocs2` | `fabot_ocs2` | `Ocs2ServiceHandle` | `Ocs2Config` |
| `robot.services.xrt` | `fabot_xrt` | `XrtServiceHandle` | `XrtConfig` |
| `robot.services.inex` | `fabot_inex` | `InexServiceHandle` | `InexConfig` |
| `robot.services.media` | `fabot_media` | `MediaServiceHandle` | `MediaConfig` |
| `robot.services.mediamtx` | `fabot_mediamtx` | `MediamtxServiceHandle` | `MediamtxConfig` |
| `robot.services.rmw_zenohd` | `fabot_rmw_zenohd` | `RmwZenohdServiceHandle` | `RmwZenohdConfig` |
| `robot.services.time_sync` | `fabot_time_sync` | `TimeSyncServiceHandle` | `TimeSyncConfig` |
| `robot.services.vr_video` | `fabot_vr_video` | `VrVideoServiceHandle` | `VrVideoConfig` |
| `robot.services.host.orbbec_launch_files` | — | 主机服务方法 | `list[HostOrbbecLaunchFile]` |
| `robot.services.tf` | `fabot_tf` | `TfServiceHandle` | `TfConfig` |
| `robot.services.urdf` | `fabot_urdf` | `UrdfServiceHandle` | `UrdfConfig` |
| `robot.services.kinematics` | `fabot_kinematics` | `KinematicsServiceHandle` | `KinematicsConfig` |

[`robot.services.inex`](../../reference/services/inex.md) 支持查询监测状态和读写本机 `runtime` 配置。启停规则随场景保存。仅在业务空闲、运控和监测均已停止且没有待生效配置时单独提交。

- `host` 是机器人主机侧的诊断和运控设置暂存入口，见下文「主机服务」。
- `ros2` 提供节点、话题、服务、动作与参数的查询和调用，见下文「ROS 2 图访问」。
- `obs_collector` 负责日志、指标、事件和冻帧的落盘，见下文「观测采集服务」。
- `ocs2` 按 `launch` 在下一次启动时拉起运控。默认 `hardware` 是 `mock_components`。字段见 [ocs2](../../reference/services/ocs2.md)。
- `xrt` 是按需启停的头显接收服务，给 VR 技能的机载采集用，见下文「头显接收服务」。
- 相机 launch 文件用 `robot.services.host.orbbec_launch_files()`，见 [Orbbec 相机 launch 文件](../../reference/services/orbbec_sdk_ros2.md)。
- `tf` 是机器人侧坐标服务，见下文「坐标服务」。客户端读树用 `robot.frames`。
- `urdf` 读模型清单、按范围读资源并推送 `model_changed`，见下文「模型与运动学」。整份模型用 `robot.urdf.load()`。
- `kinematics` 提供只读正逆运动学、限位、碰撞检测与轨迹预演（快捷入口 `robot.kinematics`），见 [kinematics](../../reference/services/kinematics.md)。

服务均可读取配置。没有配置域的句柄没有可写参数。

## 平台操作

| 操作 | 说明 |
|------|------|
| `start()` / `stop()` / `restart()` | 生命周期控制 |
| `status()` | `ServiceState` 快照 |
| `is_running()` | 运行中判断（等价于 `status().is_running`） |
| `get_config()` / `set_config(cfg)` | 读取 / CAS 修改服务配置（冲突抛 `ConfigurationConflict`） |

```python
svc = robot.services.ros2                # Ros2ServiceHandle
svc.start()
print(svc.status(), svc.is_running())

cfg = svc.get_config()                  # 强类型配置 dataclass
svc.set_config(cfg)                     # CAS，冲突抛 ConfigurationConflict
```

## 生命周期控制

`start()` / `stop()` / `restart()` 是同步调用：向平台下发期望状态，指令失败时抛 `FabotError`（见 [错误处理](../diagnostics/errors.md)）。进程状态迁移是异步的，调用返回后用 `status()` / `is_running()` 确认，或订阅 `service_state_changed` 事件跟踪迁移。

:::warning
`stop()` / `restart()` 会影响依赖该服务的功能，请确认影响面后再操作。`ros2` 重启期间经它访问的 ROS 2 图与动作不可用；`obs_collector` 重启期间观测数据停止落盘。
:::

## 状态查询

`status()` 返回 `ServiceState`：

| 字段 | 类型 | 说明 |
|------|------|------|
| `service_id` | `str` | 服务 id（如 `fabot_ros2`） |
| `desired` | `ServiceDesiredState` | 期望状态：`Unknown` / `Running` / `Stopped` |
| `state` | `ServiceRunState` | 观测状态：`Unknown` / `Starting` / `Ready` / `Stopping` / `Stopped` / `Failed` |
| `pid` | `int` | 进程号（未运行时为 `-1`） |
| `restart_count` | `int` | 累计重启次数 |
| `source_instance_id` | `str` | 状态来源实例 id |

另有两个便捷属性：`is_running`（`state` 为 `Starting` / `Ready`）与 `is_ready`（`state` 为 `Ready`）。

## 服务配置

`get_config()` 返回强类型配置 dataclass（支持 `to_yaml()` / `from_yaml()` / `field_options()`）；`set_config(cfg)` 以 CAS 提交，与当前状态冲突时抛 `ConfigurationConflict`（见 [错误处理](../diagnostics/errors.md)），成功后返回重新读取的最新配置。

```python
from fabot.errors import ConfigurationConflict

svc = robot.services.obs_collector
cfg = svc.get_config()
print(cfg.to_yaml())                    # 当前生效的 obs 配置

cfg.obs.retention_days.log = 14         # 各字段为强类型，枚举可传字符串
try:
    cfg = svc.set_config(cfg)           # CAS；成功后返回最新配置
except ConfigurationConflict:
    cfg = svc.get_config()              # 重新读取，合并修改后重试
```

`ObsCollectorConfig.field_options()` 给出每个字段的合法取值，可直接用来构建下拉框。取值以装到手上的 SDK 为准——枚举会随版本增删，用它返回的元组而不是硬编码候选列表。冲突重试的通用模式与整机配置一致，见 [配置管理](./configuration.md)。

`obs_collector` 只在启动时读配置：保存后要 `stop()` 再 `start()` 才生效。

## ROS 2 图访问

`robot.services.ros2` 在本机与机器人之间桥接 ROS 2 图。查询类是短 Command，读的是服务侧缓存，`wait_ms` 是等待图收敛的时间（毫秒）：

```python
svc = robot.services.ros2
print(svc.list_nodes(include_hidden=False, wait_ms=500))
print(svc.list_topics(include_hidden=False, wait_ms=500))
print(svc.topic_info(name="/scan", include_hidden=False, wait_ms=500))
print(svc.list_parameters(node="/controller_manager", include_hidden=False, wait_ms=500))
```

| 方法 | 说明 |
|------|------|
| `list_nodes` / `node_info` | 列出节点 / 读单个节点信息 |
| `list_topics` / `topic_info` | 列出话题 / 读单个话题的端点与类型 |
| `list_services` / `service_type` | 列出服务 / 查某个服务的类型名 |
| `list_actions` | 列出动作 |
| `call_service(name, message_type, payload)` | 调用服务；`payload` 是 JSON 字符串，返回 JSON 字符串 |
| `publish(name, message_type, payload)` | 发布一条消息 |
| `subscribe(name, message_type, reliability, depth)` / `unsubscribe(subscription_id)` | 订阅话题，后续消息经 `robot.services.ros2.messages()` 通道取 |
| `get_parameter` / `set_parameter` / `list_parameters` | 节点参数读写（值同样是 JSON 字符串） |
| `send_goal(...)` | 发送动作目标，返回 `SendGoalOperation` |
| `listen(name, message_type, reliability=0, depth=10)` | 打开一条消息通道，取订阅到的消息 |

短 Command 默认超时 3000 ms；`call_service` / `publish` / `send_goal` 的 `timeout_ms` 是必填参数，`set_parameter` 默认 10000 ms。所有载荷都以 JSON 字符串进出，不要在客户端假设具体消息类型的 Python 对象。`send_goal` 返回 Operation，用法与其他 Operation 一致。

`Ros2Config` 只有 `node` 一个配置域（`node_name` / `namespace`）；ROS 2 的 domain id 在 `robot.environments.ros2` 里，不在服务配置里。

## 观测采集服务

`robot.services.obs_collector` 管理观测数据的落盘：配额、各类数据的容量与保留天数、冻结快照的前后窗口。

```python
svc = robot.services.obs_collector
cfg = svc.get_config()
print(cfg.obs.quota_percent, cfg.obs.retention_days.log)
print(svc.status())
```

`ObsCollectorConfig.obs` 的主要字段：

| 字段 | 说明 |
|------|------|
| `quota_percent` | 分区配额占用上限（百分比） |
| `max_size_mb.log` / `metric` / `event` | 各类数据的单文件上限 |
| `retention_days.log` / `metric` / `freeze` / `event` | 各类数据的保留天数 |
| `freeze_pre_sec` / `freeze_post_sec` / `freeze_cooldown_sec` | 冻结快照的前后窗口与冷却时间 |
| `maintenance_interval_sec` | 清理任务周期 |
| `queue_capacity` | 写入队列长度 |
| `flight_recorder_mb` / `max_frame_kb` | 飞行记录器内存预算与单帧上限 |

要查磁盘占用和冻帧清单，用 `get_store()`。要查历史日志，用 `query_logs()`。要查历史指标，用 `query_metrics()` 或 `query_metrics_page()`。返回对象的属性是驼峰。字段见 [观测采集](../../reference/services/obs_collector.md)。

```python
store = svc.get_store()
logs = svc.query_logs(min_level="WARN", limit=50)
metrics = svc.query_metrics(limit=50)
page = svc.query_metrics_page(limit=100)
```

## 主机服务

`robot.services.host` 是机器人主机侧入口：诊断、相机共享内存探测、运控设置的暂存与提交。进程方法是 `start` / `stop` / `restart` / `status` / `is_running`，配置用 `get_config` / `set_config` / `edit_config`。业务方法见 [host](../../reference/services/host.md)。

## 头显接收服务

`robot.services.xrt` 按需启停头显接收进程，给 VR 技能的机载采集用。句柄上只有启停、状态和 `capture` 配置，没有业务命令。采集概况和诊断在 VR 技能上查询：`get_capture_status()`、`get_capture_diagnostics()`。见 [xrt](../../reference/services/xrt.md) 与 [VR 遥操](../../reference/skills/vr_teleop.md)。

```python
xrt = robot.services.xrt
if not xrt.is_running():
    xrt.start()
print(xrt.status(), xrt.get_config().capture.stop_timeout_ms)
```

## 坐标服务

`robot.services.tf` 读写机器人侧坐标：`get_tree`、`lookup_transform`、`set_frame`、`remove_frame`、`set_tool`、`apply_calibration`、`dynamic_stream`。客户端的 `robot.frames` 是另一套入口，见 [坐标系](../../reference/frames.md) 与 [tf](../../reference/services/tf.md)。

## 模型与运动学

`robot.services.urdf` 用 `get_manifest()` / `query_manifest()` 拿清单，用 `read_resource()` 按范围读资源，并通过 `model_changed()` 推送模型切换。整份模型与缓存走客户端 `robot.urdf.info()` / `robot.urdf.load()` 与 `robot.events.model_changed`，见 [urdf](../../reference/services/urdf.md)。

`robot.kinematics`（等价 `robot.services.kinematics`）基于固定模型快照提供只读 `compute_fk`、`compute_ik`、`get_motion_limits`、`check_collision` 与 `validate_trajectory`，不请求控制锁，见 [kinematics](../../reference/services/kinematics.md)。

## 运行环境配置

`robot.environments` 读写机器人运行环境的配置，目前只有 `ros2`。它与 `robot.services.ros2` 不同：前者是**配置**（domain id、是否只监听本机、路由器），后者是**进程**。

```python
env = robot.environments.ros2
print(env.get_config().communication.domain_id)

cfg = env.get_config()
cfg.communication.domain_id = 42
env.set_config(cfg)                     # CAS，冲突抛 ConfigurationConflict
```

`Ros2EnvironmentHandle` 只有 `get_config()` / `set_config()` / `edit_config()`，没有 `start()` / `stop()`。

## 观察服务状态变化

服务状态迁移通过整机事件 `robot.events.service_state_changed` 推送（`ServiceStateChangedEvent`）：

```python
def on_service_state(event):
    st = event.service_state                # ServiceState
    print(st.service_id, st.desired, st.state, st.is_running)

token = robot.events.service_state_changed.subscribe(on_service_state)
```

回调在 SDK I/O 线程执行，须保持轻量，禁止在回调内调用 `start()` 等阻塞 API；订阅的通用约定见 [事件与数据通道](../data/events-channels.md)。

:::note
`Robot.mock()` 返回的 `MockRobot` 提供 `robot.services`，但控制操作只返回成功、运行状态保持在内存中；涉及真实服务行为的测试仍需真机或平台侧环境，见 [Mock 测试](../testing/mock.md)。
:::

## 相关

- 服务接口参考：[平台服务概览](../../reference/services/index.md)
- 配置域读写与冲突重试：[配置管理](./configuration.md)
- 服务状态事件与订阅约定：[事件与数据通道](../data/events-channels.md)
