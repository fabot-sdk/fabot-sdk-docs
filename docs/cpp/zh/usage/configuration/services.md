---
title: 平台服务管理
status: draft
owner: fabot-core
updated: 2026-12-31
---

# 平台服务管理

服务的启停、状态与配置，以及运行环境的配置入口。

> 本页与 [Python 文档同名页](../../../python/usage/configuration/services.md) 逐路径对应，内容是 C++ SDK 的写法。

## 服务

> 自 1.2.0-alpha.4 起 · 所有服务句柄均提供 `start()`、`stop()`、`restart()`、`status()` 和 `is_running()`。启停仍受依赖和联锁检查约束。

需要连同依赖启动时用 `start(true)`。确认下游影响后可用 `stop(true)` 级联停止。返回操作回执后检查最终结果。

| 服务 | 访问器 | 配置 | 做什么 |
|------|--------|------|--------|
| `host` | `robot.services().host()` | `HostdConfig` | 主机诊断、运控设置暂存 |
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` | 落盘，以及 `query_logs` / `query_metrics` / `query_metrics_page` / `get_store` |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` | 按 `launch` 启动运控。默认硬件是 `MockComponents` |
| `xrt` | `robot.services().xrt()` | `XrtConfig` | 按需启停的头显接收服务，给 VR 技能的机载采集用 |
| `inex` | `robot.services().inex()` | `InexConfig` | 监测状态与本机配置 |
| `media` | `robot.services().media()` | `MediaConfig` | 注册视频源，申请和释放视频流租约。 |
| `mediamtx` | `robot.services().mediamtx()` | `MediamtxConfig` | 管理媒体转发进程。视频源与租约通过 media 句柄管理。 |
| `rmw_zenohd` | `robot.services().rmw_zenohd()` | `RmwZenohdConfig` | 管理 ROS 2 的 Zenoh 路由进程。重启前检查依赖该路由的节点。 |
| `time_sync` | `robot.services().time_sync()` | `TimeSyncConfig` | 查询时钟域、PTP 锁定状态、偏移与不确定度。 |
| `vr_video` | `robot.services().vr_video()` | `VrVideoConfig` | 配置左右相机话题、监听地址和端口，管理 VR 视频进程。 |
| Orbbec launch 文件 | `robot.services().host().orbbec_launch_files()` | — | 不再有独立相机服务句柄，见 [Orbbec 相机 launch 文件](../../reference/services/orbbec_sdk_ros2.md) |
| `ros2` | `robot.services().ros2()` | `Ros2Config` | ROS 2 图访问 |
| `tf` | `robot.services().tf()` | `TfConfig` | 机器人侧坐标 |
| `urdf` | `robot.services().urdf()` | `UrdfConfig` | 模型清单、按范围读资源与变更流 |
| `kinematics` | `robot.services().kinematics()` | `KinematicsConfig` | 只读正逆运动学、限位、碰撞与轨迹预演 |

[`robot.services().inex()`](../../reference/services/inex.md) 支持查询监测状态和读写本机 `runtime` 配置。启停规则随场景保存。仅在业务空闲、运控和监测均已停止且没有待生效配置时单独提交。

## 统一句柄

```cpp
auto& svc = robot.services().ros2();

svc.start();                          // 只改期望，不等就绪
while (!svc.is_running()) {
    std::this_thread::sleep_for(std::chrono::milliseconds{200});
}
const auto st = svc.status();
svc.stop();
svc.restart();

const auto cfg = svc.get_config();
svc.set_config(cfg);
```

## 生命周期语义

| 操作 | 行为 |
|------|------|
| `start()` | 拉起进程；返回成功不代表就绪 |
| `stop()` | 先排空硬依赖再停；超时返回 `kServiceDrainTimeout` 且进程继续运行 |
| `restart()` | 等旧进程退出后拉起；1 秒不退即 `SIGKILL` |
| `status()` | 读 `fabot::client::ServiceState` |

:::warning 超时不代表已停止
`stop()` 超时返回 `kServiceDrainTimeout` 时进程还在跑，Manager 会把期望改回 `Running`。不要当成已停止。
:::

## 主机、坐标与模型

`robot.services().host()` 做诊断、相机共享内存探测和运控设置暂存。方法见 [host](../../reference/services/host.md)。

`robot.services().xrt()` 按需启停头显接收进程，给 VR 技能的机载采集用。句柄上只有启停、状态和 `capture` 配置。采集概况和诊断在 VR 技能上：`get_capture_status()`、`get_capture_diagnostics()`。见 [xrt](../../reference/services/xrt.md) 与 [VR 遥操](../../reference/skills/vr_teleop.md)。

`robot.services().tf()` 是机器人侧坐标服务：`get_tree`、`lookup_transform`、`set_frame`、`remove_frame`、`set_tool`、`apply_calibration`、`dynamic_stream`。客户端另有 `robot.frames()`。见 [tf](../../reference/services/tf.md) 与 [坐标系](../../reference/frames.md)。

`robot.services().urdf()` 用 `get_manifest()` / `query_manifest()`、`read_resource()` 与 `model_changed()` 读清单、拉片段并接收变更。整份模型与缓存走 `robot.urdf().info()` / `load()` 与 `robot.events().model_changed`，见 [urdf](../../reference/services/urdf.md)。

`robot.kinematics()`（等价 `robot.services().kinematics()`）提供只读 `compute_fk`、`compute_ik`、`get_motion_limits`、`check_collision` 与 `validate_trajectory`，不请求控制锁，见 [kinematics](../../reference/services/kinematics.md)。

历史日志、历史指标和存储快照在观测采集上：`query_logs()`、`query_metrics()`、`query_metrics_page()` 与 `get_store()`。见 [观测采集](../../reference/services/obs_collector.md)。

## 运行环境

运行环境只读写配置，不控制进程：

```cpp
auto& env = robot.environments().ros2();
auto cfg = env.get_config();
env.set_config(cfg);                  // 影响下次启动
```

## 相关

- [技能、服务与类型化配置](../../reference/services/index.md)
- [ROS 2 服务](../../reference/services/ros2.md)：图访问与业务方法
- [观测采集](../../reference/services/obs_collector.md)：落盘、`query_logs`、`query_metrics`、`query_metrics_page` 与 `get_store`
- [主机服务](../../reference/services/host.md)
- [头显接收服务](../../reference/services/xrt.md)
- [坐标服务](../../reference/services/tf.md)
- [模型资源](../../reference/services/urdf.md)

