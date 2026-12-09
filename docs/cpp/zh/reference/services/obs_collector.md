---
title: 观测采集 ObsCollector
status: draft
description: C++ ObsCollectorServiceHandle：日志 / 指标 / 事件的持久化采集服务，启停、状态与类型化配置读写。
owner: fabot-core
updated: 2026-12-09
---

# 观测采集 ObsCollector

`robot.services().obs_collector()` 返回 `ObsCollectorServiceHandle`，对应机器人侧负责日志、指标与事件落盘的常驻进程。

头文件：`<fabot/services.hpp>`。

## 方法索引

| 方法 | 说明 |
|------|------|
| `start()` | 拉起进程，不等待就绪 |
| `stop()` | 停止进程 |
| `restart()` | 重启进程 |
| `state()` | `fabot::client::ServiceState` |
| `is_running()` | 是否在运行 |
| `get_config()` / `set_config(cfg)` | `fabot::services::obs_collector::ObsCollectorConfig` |

## 用法

```cpp
auto& obs = robot.services().obs_collector();
if (!obs.is_running()) {
    obs.start();
}

auto cfg = obs.get_config();
// 改配额或保留策略后写回
obs.set_config(cfg);
```

## 读落盘状态

配额使用率、各目录占用与冻结文件清单不在配置里，用 `robot.obs().store()`：

```cpp
const auto store = robot.obs().store();
std::cout << store.root << " used " << store.used_bytes << " / "
          << store.quota_bytes << '\n';
```

采集器不在跑时这个查询会超时——先确认 `is_running()`。

## 相关

- [技能、服务与类型化配置](./index.md)
- [日志、指标与可观测性](../../usage/diagnostics/observability.md)：日志、指标与冻结的用法
- [观测采集（Python）](../../../python/reference/services/obs_collector.md)：同一能力的 Python 参考
