---
title: 平台服务管理
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 平台服务管理

服务的启停、状态与配置，以及运行环境的配置入口。

> 本页与 [Python 文档同名页](../../../python/usage/configuration/services.md) 逐路径对应，内容是 C++ SDK 的写法。

## 服务

`host`、`obs_collector`、`ocs2`、`ros2`、`xrt` 可以启停。`tf` 与 `urdf` 没有进程控制。独立的 Orbbec 相机服务句柄已经不在 SDK 里。

| 服务 | 访问器 | 配置 | 做什么 |
|------|--------|------|--------|
| `host` | `robot.services().host()` | `HostdConfig` | 主机诊断、运控设置暂存 |
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` | 落盘，以及 `query_logs` / `query_metrics` / `query_metrics_page` / `get_store` |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` | 按 `launch` 启动运控。默认硬件是 `MockComponents` |
| `xrt` | `robot.services().xrt()` | `XrtConfig` | 按需启停的头显接收服务，给 VR 技能的机载采集用 |
| Orbbec launch 文件 | `robot.services().host().orbbec_launch_files()` | — | 不再有独立相机服务句柄，见 [Orbbec 相机 launch 文件](../../reference/services/orbbec_sdk_ros2.md) |
| `ros2` | `robot.services().ros2()` | `Ros2Config` | ROS 2 图访问 |
| `tf` | `robot.services().tf()` | — | 机器人侧坐标，没有启停 |
| `urdf` | `robot.services().urdf()` | — | 模型清单与按范围读资源，没有启停 |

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

`robot.services().urdf()` 用 `get_manifest()` 与 `read_resource()` 读清单和资源片段。整份模型是 `robot.urdf().load()`。见 [urdf](../../reference/services/urdf.md)。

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

