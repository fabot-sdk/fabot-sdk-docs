---
title: 平台服务管理
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 平台服务管理

服务的启停、状态与配置，以及运行环境的配置入口。

> 本页与 [Python 文档同名页](../../../python/usage/configuration/services.md) 逐路径对应，内容是 C++ SDK 的写法。

## 四个服务

| 服务 | 访问器 | 配置 |
|------|--------|------|
| `obs_collector` | `robot.services().obs_collector()` | `ObsCollectorConfig` |
| `ocs2` | `robot.services().ocs2()` | `Ocs2Config` |
| `orbbec_sdk_ros2` | `robot.services().orbbec_sdk_ros2()` | `OrbbecSdkRos2Config` |
| `ros2` | `robot.services().ros2()` | `Ros2Config` |

## 统一句柄

```cpp
auto& svc = robot.services().ros2();

svc.start();                          // 只改期望，不等就绪
while (!svc.is_running()) {
    std::this_thread::sleep_for(std::chrono::milliseconds{200});
}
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

:::warning 超时不代表已停止
`stop()` 超时返回 `kServiceDrainTimeout` 时进程还在跑，Manager 会把期望改回 `Running`。不要当成已停止。
:::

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
- [观测采集](../../reference/services/obs_collector.md)：落盘状态

## 相关


