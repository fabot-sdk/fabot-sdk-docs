---
title: 日志、指标与可观测性
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 日志、指标与可观测性

日志订阅与历史、自定义指标、冻结飞行记录器与观测存储快照。

> 本页与 [Python 文档同名页](../../../python/usage/diagnostics/observability.md) 逐路径对应，内容是 C++ SDK 的写法。

## 日志

```cpp
auto token = robot.logs().subscribe(
    [](fabot::client::Result<fabot::client::LogRecord> record) {
        if (record) { /* record.value().message */ }
    },
    fabot::client::LogLevel::Info);       // 包含下限

const auto history = robot.logs().history(
    fabot::client::LogLevel::Info, /*slot=*/"", /*unit=*/"", /*limit=*/200);
```

`LogLevel`：`Debug = 0` / `Info = 1` / `Warn = 2` / `Error = 3`。

上报自定义日志用 `emit` 或级别快捷入口：

```cpp
robot.logs().info("started", "boot");
robot.logs().warn("battery low");
```

## 指标

```cpp
robot.metrics().gauge("my_queue_depth", 3.0);
robot.metrics().counter("my_requests", 1.0);

const auto snapshot = robot.metrics().snapshot();
std::cout << "commands ok=" << snapshot.command_success
          << " fail=" << snapshot.command_failure << '\n';
```

`history()` 从观测采集器取（需要它在线）；`snapshot()` 是 SDK 自身计数，纯本地。

## 冻结飞行记录器

```cpp
robot.freeze("operator requested", 0U, "my_app");
```

## 观测存储

```cpp
const auto store = robot.obs().store();
std::cout << store.root << " used " << store.used_bytes
          << " / " << store.quota_bytes << '\n';
```

采集器不在跑时该查询超时。

## 相关

- [核心类型与枚举](../../reference/types.md)：`LogRecord` / `MetricRecord` / `ObsStore` 字段
- [文本目录](./catalogs.md)：C++ 无文本渲染
- [观测采集服务](../../reference/services/obs_collector.md)：配额与保留策略

## 相关


