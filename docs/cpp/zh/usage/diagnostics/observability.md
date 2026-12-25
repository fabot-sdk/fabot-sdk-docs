---
title: 日志、指标与可观测性
status: draft
owner: fabot-core
updated: 2026-12-17
---

# 日志、指标与可观测性

日志订阅与历史查询、自定义指标、冻结飞行记录器与观测存储快照。

> 本页与 [Python 文档同名页](../../../python/usage/diagnostics/observability.md) 逐路径对应，内容是 C++ SDK 的写法。

## 日志

```cpp
auto token = robot.logs().subscribe(
    [](fabot::client::Result<fabot::client::LogRecord> record) {
        if (record) { /* record.value().message */ }
    },
    fabot::client::LogLevel::Info);       // 包含下限

fabot::obs_collector::LogQuery query;
query.limit = 200;
const auto history = robot.services().obs_collector().query_logs(query);
// history.records：unique_ptr<fabot::telemetry::LogRecord> 列表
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

`query_logs` 从观测采集器取历史（需要它在线），请求对象是 `LogQuery`（`unit` / `slot` / `min_level` / `limit`，`min_level` 是字符串）；`snapshot()` 是 SDK 自身计数，纯本地。位置参数重载 `query_logs(unit, slot, min_level, limit, timeout)` 直接返回 `std::vector<std::unique_ptr<fabot::telemetry::LogRecord>>`。

历史指标也在观测采集器上。位置参数重载 `query_metrics(unit, name, limit, timeout)` 返回 `std::vector<std::unique_ptr<fabot::telemetry::MetricRecord>>`；请求体重载收 `MetricQuery`（`unit` / `name` / `limit`），返回 `MetricHistory`。`query_metrics_page` 的两个重载都返回 `MetricPage`（`records` 与 `next_cursor`）。位置参数是 `unit, name, limit, start_us, end_us, cursor, timeout`；请求体是 `MetricPageQuery`。时间窗口是 `[start_us, end_us)`，UTC 纪元微秒，`0` 表示该侧开放。`next_cursor` 为空表示没有更早的样本。成员是下划线；记录身份里的模块字段是 `module_`。字段见 [观测采集](../../reference/services/obs_collector.md)。

```cpp
fabot::obs_collector::MetricPageQuery page_query;
page_query.limit = 100;
const auto page = robot.services().obs_collector().query_metrics_page(page_query);
```

## 冻结飞行记录器

```cpp
robot.freeze("operator requested", 0U, "my_app");
```

## 观测存储

```cpp
const auto store = robot.services().obs_collector().get_store();
std::cout << store.root << " used " << store.used_bytes
          << " / " << store.quota_bytes << '\n';
```

采集器不在跑时该查询超时。

## 相关

- [核心类型与枚举](../../reference/types.md)：`LogRecord` / `MetricRecord` / `ObsStore` 字段
- [文本目录](./catalogs.md)：C++ 无文本渲染
- [观测采集服务](../../reference/services/obs_collector.md)：配额与保留策略

## 相关


