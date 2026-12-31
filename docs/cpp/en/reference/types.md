---
title: Types & Enums
status: draft
description: Field-level reference for fabot C++ SDK structs and enums — RobotState two-axis state, EstopState, SlotHealth, StatusBag, LogRecord, MetricRecord, PingReport, SelfCheckReport, ObsStore, plus the RobotStatus and RobotFaults slot layout.
owner: fabot-core
updated: 2026-12-31
---

# Types & Enums

This page is the lookup table for structs and enums in the `fabot::client` namespace. Header: `fabot_client_cpp/types.hpp`.

## JointState

Pair `names` and `positions` from the same sample. Older versions may omit names. Missing feedback can leave `velocities` and `efforts` empty.

## State axes

Robot state splits into two independent axes: `mode` is the run mode, `health` is the health level. Never infer one from the other.

| Enum | Values |
|------|--------|
| `RobotMode` | `Unknown` / `Idle` / `Running` / `Estopped` |
| `HealthState` | `Unknown` / `Normal` / `Degraded` / `Fault` / `Fatal` |
| `LifecycleState` | `Unknown` / `Unconfigured` / `Inactive` / `Active` / `Draining` / `Failed` |
| `SlotRuntimeStatus` | `Unknown` / `Unplaced` / `Placing` / `Ready` / `Terminating` / `Switching` |
| `CapabilityStateClass` | `Unknown` / `Nominal` / `Degraded` / `Fault` |

### RobotState

| Field | Type | Meaning |
|-------|------|---------|
| `mode` | `RobotMode` | Run mode |
| `health` | `HealthState` | Health level |
| `root_causes` | `std::vector<DiagnosticReason>` | Root causes when `health` is not Normal; empty otherwise |
| `domains` | `std::vector<DomainHealth>` | Per-domain aggregation, sorted by domain key |
| `revision` | `std::uint64_t` | State revision |
| `timestamp_us` | `std::uint64_t` | Wall clock of the last state or root-cause change |
| `source_instance_id` | `std::string` | Instance the state came from |

Convenience predicates: `is_running()` / `is_idle()` / `is_estopped()` / `is_normal()` / `is_degraded()` / `is_fault()` / `is_fatal()`.

| Sub-struct | Fields |
|------------|--------|
| `DiagnosticReason` | `code` (diagnostic code), `source` |
| `DomainHealth` | `domain`, `health`, `reasons` (`std::vector<DiagnosticReason>`) |

## Emergency stop

### EstopState

| Field | Type | Meaning |
|-------|------|---------|
| `asserted` | `bool` | Whether the latch is asserted |
| `revision` | `std::uint64_t` | Increments when the latch goes empty → non-empty or back |
| `asserted_at_us` | `std::uint64_t` | Assertion time |
| `cleared_at_us` | `std::uint64_t` | Clear time |
| `reason` | `std::string` | Reason |
| `source_id` | `std::string` | Source id |
| `active_sources` | `std::vector<EStopSource>` | Sources still held |

`EStopSource`: `source_id`, `reason`, `asserted_at_us`.

## Slot health

### SlotHealth

| Field | Type | Meaning |
|-------|------|---------|
| `is_usable` | `bool` | Lifecycle `Active` and health `Normal` / `Degraded` |
| `lifecycle` | `LifecycleState` | Lifecycle |
| `health` | `HealthState` | Health level |
| `standing_faults` | `std::uint32_t` | Standing fault count, returned as-is; does not affect usability |

### CapabilityLifecycleSnapshot

| Field | Type | Meaning |
|-------|------|---------|
| `lifecycle` | `LifecycleState` | Lifecycle |
| `health` | `HealthState` | Health level |
| `pbit_completed` | `bool` | Whether power-on self-test finished |
| `source_instance_id` | `std::string` | Descriptor source instance |

### StatusBag

| Field | Type | Meaning |
|-------|------|---------|
| `revision` | `std::uint64_t` | Status revision |
| `payload` | `BytesPayload` | Raw payload |
| `content_hash` | `std::string` | Content hash |
| `source_instance_id` | `std::string` | Source instance |

A status bag is a GET snapshot with **no subscription entry**: GET first, then subscribe to events.

## Robot-wide aggregation

### RobotStatus

Returned by `robot.status()`, with a fixed set of status bags:

| Field | Type |
|-------|------|
| `generation` / `revision` | `std::uint64_t` |
| `power_1` / `power_2` | `fabot::power::Status` |
| `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` | `fabot::camera::Status` |
| `screen` | `fabot::screen::Status` |
| `voice` | `fabot::voice::Status` |
| `lift` | `fabot::lift::Status` |

### RobotFaults

Returned by `robot.faults()`, holding one semantic fault bag per slot: `body`, `left_arm`, `right_arm`, `left_hand`, `right_hand`, `left_gripper`, `right_gripper`, `head`, `chassis`, `power_1`, `power_2`, `io`, `motion`, `arms`, five `camera` slots, `screen`, `light`, `voice`, `lift`, plus `revision`.

:::note Two fault events, not one
A single slot's fault stream is `fabot.fault.changed` (`FaultChangedEvent`); the robot-wide aggregate is `fabot.faults.changed` (`FaultsChangedEvent`).
:::

## Logs and metrics

### LogLevel

`Debug = 0`, `Info = 1`, `Warn = 2`, `Error = 3`. `Debug` is the most verbose; `min_level` is an inclusive floor.

### LogRecord

| Field | Type | Meaning |
|-------|------|---------|
| `ts_us` | `std::uint64_t` | Timestamp |
| `level` | `LogLevel` | Level, `Info` by default |
| `component` / `action` / `message` | `std::string` | Component, action, message |
| `trace_id` / `node_id` / `instance_id` | `std::string` | Tracing and identity |
| `capability_id` / `method` / `operation_id` / `channel_id` | `std::string` | Associated capability and call |
| `error_category` | `std::string` | Error category label |
| `attrs` | `KeyValues` | Key-value attributes (`std::vector<std::pair<std::string, std::string>>`) |
| `identity` | `LogIdentity` | `unit` / `domain` / `module` / `source` |
| `code` / `seq` | `std::uint32_t` / `std::uint64_t` | Diagnostic code and sequence |
| `src` | `std::string` | Source file |
| `is_raw` | `bool` | Whether this is a raw record |

### MetricType / MetricRecord

`MetricType`: `Unknown = 0`, `Gauge = 1`, `Counter = 2`, `Histogram = 3`.

`MetricValue`: `scalar`, `count`, `sum`, `minimum`, `maximum`, `bounds`, `counts`.

`MetricRecord`: `ts_us`, `name`, `type`, `value` (`MetricValue`), `identity` (`MetricIdentity`), `start_ts_us`, `labels` (`KeyValues`), `seq`.

### SdkMetricSnapshot

| Field | Type | Meaning |
|-------|------|---------|
| `connected` | `int` | Connection state |
| `resolve_success` / `resolve_failure` / `resolve_cache_hits` | `std::uint64_t` | Resolution counters |
| `command_success` / `command_failure` | `std::uint64_t` | Command counters |
| `command_errors` | `std::map<std::string, std::uint64_t>` | Distribution by error code |
| `channel_subscriptions` | `std::uint64_t` | Current channel subscriptions |
| `log_counts` | `std::map<std::string, std::uint64_t>` | Counts by level |
| `log_records_dropped` | `std::uint64_t` | Dropped log records |
| `ts_us` / `start_ts_us` | `std::uint64_t` | Snapshot time and origin |

## Ping and self-check

### PingReport / PingSample

`PingSample`: `sequence`, `rtt_us`, `handler_us`, `shm_read_us`, `byte_count`, `probe`, `result_schema`, `result` (`std::vector<std::uint8_t>`).

`PingReport`: `samples`, `min_us`, `max_us`, `mean_us`, `p50_us`, `p99_us` (nearest-rank percentiles).

`ping` defaults to a 1000 ms timeout and accepts at most 10000 ms; negative or oversized values are rejected.

### SelfCheckReport and related types

| Enum | Values |
|------|--------|
| `SelfCheckVerdict` | `Unknown=0` / `Pass=1` / `Fail=2` / `Skip=3` |
| `SelfCheckType` | `Unknown=0` / `Pbit=1` / `Cbit=2` / `Ibit=3` |
| `FaultValueKind` | `Unknown=0` / `String=1` / `Int=2` / `Float=3` / `Bool=4` |

`SelfCheckValue`: `key`, `kind`, `text`, `integer`, `number`, `boolean`.

`SelfCheckItem`: `code`, `source`, `verdict`, `severity`, `values`, `message`, `duration_ms`.

`SelfCheckReport`: `domain`, `module`, `source`, `type`, `overall`, `severity`, `items`, `checked_at_us`, `duration_ms`.

`SlotSelfCheck`: `slot_id`, `report` (`std::optional<SelfCheckReport>`), `error`.

`RobotSelfCheck`: `overall` (`Skip` by default), `slots` (`std::vector<SlotSelfCheck>`), `duration_ms`. A failing slot does not stop the following ones, so the robot-wide `overall` becomes `Fail`; with no slot run at all it is `Skip`.

## Observability store

### ObsStore

| Field | Type | Meaning |
|-------|------|---------|
| `root` | `std::string` | Root directory |
| `quota_percent` | numeric | Quota usage percentage |
| `quota_bytes` / `used_bytes` | numeric | Quota and used bytes |
| `directories` | `std::vector<ObsDirectory>` | Recursive bytes and file count per top-level directory |
| `freezes` | `std::vector<ObsFreeze>` | The newest 100 freeze snapshots |
| `freezes_truncated` | `bool` | Whether older freezes exist |

`ObsDirectory`: `name`, `bytes`, `files`.

`ObsFreeze`: `file`, `bytes`, `modified_us`, `code`, `source` (the last two parsed from the file name).

## Events

### EventHeader / Event

`EventHeader`: `name`, `slot_id`, `capability_id`, `sequence`, `timestamp_us`, `trace_id`, `node_id`.

`Event`: `header`, `payload` (`BytesPayload`), `attrs` (key-value pairs), `level` (`LogLevel`, `Info` by default), `code`, `duration_ms`.

### Event-name constants

| Constant | Wire name |
|----------|-----------|
| `kEstopChangedEvent` | `fabot.estop.changed` |
| `kRobotStateChangedEvent` | `fabot.robot.state_changed` |
| `kConfigChangedEvent` | `fabot.config.changed` |
| `kFaultChangedEvent` | `fabot.fault.changed` |
| `kFaultsChangedEvent` | `fabot.faults.changed` |
| `kLifecycleChangedEvent` | `fabot.lifecycle.changed` |
| `kServiceStateChangedEvent` | `fabot.service.state_changed` |
| `kRegistryChangedEvent` | `fabot.registry.changed` |
| `kManagerConnectionEvent` | `fabot.manager.connection_changed` |

## See Also

- [Core Types](../usage/basics/commands-operations.md): `Result`, `Operation`, `Channel`
- [The Robot Facade](./robot.md): which methods return these types
- [Frames](./frames.md): `Transform` and the TF types
