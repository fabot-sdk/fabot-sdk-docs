---
title: Logs, Metrics and Observability
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Logs, Metrics and Observability

Live log subscription and history, custom metrics, freezing the flight recorder and the observability store snapshot.

> This page pairs path-for-path with the [Python page](../../../python/usage/diagnostics/observability.md); the content here covers the C++ SDK.

## Logs

```cpp
auto token = robot.logs().subscribe(
    [](fabot::client::Result<fabot::client::LogRecord> record) {
        if (record) { /* record.value().message */ }
    },
    fabot::client::LogLevel::Info);       // inclusive floor

const auto history = robot.logs().history(
    fabot::client::LogLevel::Info, /*slot=*/"", /*unit=*/"", /*limit=*/200);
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

`history()` reads from the observability collector (which must be running); `snapshot()` is the SDK's own counters and entirely local.

## Freezing the flight recorder

```cpp
robot.freeze("operator requested", 0U, "my_app");
```

## Observability store

```cpp
const auto store = robot.obs().store();
std::cout << store.root << " used " << store.used_bytes
          << " / " << store.quota_bytes << '\n';
```

That query times out when the collector is not running.

## See also

- [Core Types and Enums](../../reference/types.md): `LogRecord` / `MetricRecord` / `ObsStore` fields
- [Text Catalogs](./catalogs.md): no text rendering in C++
- [ObsCollector service](../../reference/services/obs_collector.md): quota and retention

## See also


