---
title: Logs, Metrics and Observability
status: draft
owner: fabot-core
updated: 2026-12-17
---

# Logs, Metrics and Observability

Live log subscription and history queries, custom metrics, freezing the flight recorder and the observability store snapshot.

> This page pairs path-for-path with the [Python page](../../../python/usage/diagnostics/observability.md); the content here covers the C++ SDK.

## Logs

```cpp
auto token = robot.logs().subscribe(
    [](fabot::client::Result<fabot::client::LogRecord> record) {
        if (record) { /* record.value().message */ }
    },
    fabot::client::LogLevel::Info);       // inclusive floor

fabot::obs_collector::LogQuery query;
query.limit = 200;
const auto history = robot.services().obs_collector().query_logs(query);
// history.records: unique_ptr<fabot::telemetry::LogRecord> rows
```

`LogLevel`: `Debug = 0` / `Info = 1` / `Warn = 2` / `Error = 3`.

Report your own logs with `emit` or the level shortcuts:

```cpp
robot.logs().info("started", "boot");
robot.logs().warn("battery low");
```

## Metrics

```cpp
robot.metrics().gauge("my_queue_depth", 3.0);
robot.metrics().counter("my_requests", 1.0);

const auto snapshot = robot.metrics().snapshot();
std::cout << "commands ok=" << snapshot.command_success
          << " fail=" << snapshot.command_failure << '\n';
```

`query_logs` reads history from the observability collector (which must be running). The request object is `LogQuery` (`unit` / `slot` / `min_level` / `limit`; `min_level` is a string). `snapshot()` is the SDK's own counters and entirely local. The positional overload `query_logs(unit, slot, min_level, limit, timeout)` returns `std::vector<std::unique_ptr<fabot::telemetry::LogRecord>>` directly.

Metric history is on the collector as well. The positional overload `query_metrics(unit, name, limit, timeout)` returns `std::vector<std::unique_ptr<fabot::telemetry::MetricRecord>>`. The request overload takes `MetricQuery` (`unit` / `name` / `limit`) and returns `MetricHistory`. Both `query_metrics_page` overloads return `MetricPage` (`records` and `next_cursor`). The positional arguments are `unit, name, limit, start_us, end_us, cursor, timeout`; the request type is `MetricPageQuery`. The window is `[start_us, end_us)`, UTC epoch microseconds, and `0` leaves that side open. An empty `next_cursor` means there is no older sample. Members are snake_case, and the module field on the record identity is `module_`. Fields are in [ObsCollector](../../reference/services/obs_collector.md).

```cpp
fabot::obs_collector::MetricPageQuery page_query;
page_query.limit = 100;
const auto page = robot.services().obs_collector().query_metrics_page(page_query);
```

## Freezing the flight recorder

```cpp
robot.freeze("operator requested", 0U, "my_app");
```

## Observability store

```cpp
const auto store = robot.services().obs_collector().get_store();
std::cout << store.root << " used " << store.used_bytes
          << " / " << store.quota_bytes << '\n';
```

That query times out when the collector is not running.

## See also

- [Core Types and Enums](../../reference/types.md): `LogRecord` / `MetricRecord` / `ObsStore` fields
- [Text Catalogs](./catalogs.md): no text rendering in C++
- [ObsCollector service](../../reference/services/obs_collector.md): quota and retention

## See also


