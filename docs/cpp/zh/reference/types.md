---
title: 类型与枚举
status: draft
description: fabot C++ SDK 的结构体与枚举字段参考：RobotState 双轴状态、EstopState、SlotHealth、StatusBag、LogRecord、MetricRecord、PingReport、SelfCheckReport、ObsStore，以及 RobotStatus 与 RobotFaults 的槽位布局。
owner: fabot-core
updated: 2026-12-31
---

# 类型与枚举

本页给出 `fabot::client` 命名空间下的结构体与枚举字段，供查表用。头文件：`fabot_client_cpp/types.hpp`。

## JointState

`names` 与 `positions` 按同一份样本配对。旧版本可能缺少名称，`velocities` 和 `efforts` 在没有相应反馈时可能为空。

## 状态轴

机器人状态拆成两条独立的轴：`mode` 表示运行模式，`health` 表示健康度。不要用其中一个推断另一个。

| 枚举 | 取值 |
|------|------|
| `RobotMode` | `Unknown` / `Idle` / `Running` / `Estopped` |
| `HealthState` | `Unknown` / `Normal` / `Degraded` / `Fault` / `Fatal` |
| `LifecycleState` | `Unknown` / `Unconfigured` / `Inactive` / `Active` / `Draining` / `Failed` |
| `SlotRuntimeStatus` | `Unknown` / `Unplaced` / `Placing` / `Ready` / `Terminating` / `Switching` |
| `CapabilityStateClass` | `Unknown` / `Nominal` / `Degraded` / `Fault` |

### RobotState

| 字段 | 类型 | 说明 |
|------|------|------|
| `mode` | `RobotMode` | 运行模式 |
| `health` | `HealthState` | 健康度 |
| `root_causes` | `std::vector<DiagnosticReason>` | `health` 非 Normal 时的根因；Normal 时为空 |
| `domains` | `std::vector<DomainHealth>` | 按域聚合的健康，按域键排序 |
| `revision` | `std::uint64_t` | 状态修订号 |
| `timestamp_us` | `std::uint64_t` | 上次状态或根因变化的墙钟时间 |
| `source_instance_id` | `std::string` | 状态来源实例 |

便捷判定：`is_running()` / `is_idle()` / `is_estopped()` / `is_normal()` / `is_degraded()` / `is_fault()` / `is_fatal()`。

| 子结构 | 字段 |
|--------|------|
| `DiagnosticReason` | `code`（诊断码）、`source` |
| `DomainHealth` | `domain`、`health`、`reasons`（`std::vector<DiagnosticReason>`） |

## 急停

### EstopState

| 字段 | 类型 | 说明 |
|------|------|------|
| `asserted` | `bool` | 锁存是否按下 |
| `revision` | `std::uint64_t` | 锁存从空变非空或反向时递增 |
| `asserted_at_us` | `std::uint64_t` | 按下时间 |
| `cleared_at_us` | `std::uint64_t` | 解除时间 |
| `reason` | `std::string` | 原因 |
| `source_id` | `std::string` | 来源 id |
| `active_sources` | `std::vector<EStopSource>` | 仍按下的来源列表 |

`EStopSource`：`source_id`、`reason`、`asserted_at_us`。

## 槽位健康

### SlotHealth

| 字段 | 类型 | 说明 |
|------|------|------|
| `is_usable` | `bool` | 生命周期 `Active` 且健康为 `Normal` / `Degraded` |
| `lifecycle` | `LifecycleState` | 生命周期 |
| `health` | `HealthState` | 健康度 |
| `standing_faults` | `std::uint32_t` | 驻留故障数，按快照原样返回，不参与可用性判断 |

### CapabilityLifecycleSnapshot

| 字段 | 类型 | 说明 |
|------|------|------|
| `lifecycle` | `LifecycleState` | 生命周期 |
| `health` | `HealthState` | 健康度 |
| `pbit_completed` | `bool` | 上电自检是否完成 |
| `source_instance_id` | `std::string` | 描述符来源实例 |

### StatusBag

| 字段 | 类型 | 说明 |
|------|------|------|
| `revision` | `std::uint64_t` | 状态修订号 |
| `payload` | `BytesPayload` | 原始载荷 |
| `content_hash` | `std::string` | 内容哈希 |
| `source_instance_id` | `std::string` | 来源实例 |

状态袋是 GET 快照，**没有订阅入口**：先 GET，再订阅事件。

## 整机聚合

### RobotStatus

由 `robot.status()` 返回，字段固定为各槽位状态袋：

| 字段 | 类型 |
|------|------|
| `generation` / `revision` | `std::uint64_t` |
| `power_1` / `power_2` | `fabot::power::Status` |
| `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` | `fabot::camera::Status` |
| `screen` | `fabot::screen::Status` |
| `voice` | `fabot::voice::Status` |
| `lift` | `fabot::lift::Status` |

### RobotFaults

由 `robot.faults()` 返回，字段为各槽位的语义故障袋：`body`、`left_arm`、`right_arm`、`left_hand`、`right_hand`、`left_gripper`、`right_gripper`、`head`、`chassis`、`power_1`、`power_2`、`io`、`motion`、`arms`、五路 `camera`、`screen`、`light`、`voice`、`lift`，外加 `revision`。

:::note 两个故障事件不是一回事
槽位的故障流是 `fabot.fault.changed`（`FaultChangedEvent`），整机聚合才是 `fabot.faults.changed`（`FaultsChangedEvent`）。
:::

## 日志与指标

### LogLevel

`Debug = 0`、`Info = 1`、`Warn = 2`、`Error = 3`。`Debug` 最啰嗦；`min_level` 是包含下限。

### LogRecord

| 字段 | 类型 | 说明 |
|------|------|------|
| `ts_us` | `std::uint64_t` | 时间戳 |
| `level` | `LogLevel` | 级别，默认 `Info` |
| `component` / `action` / `message` | `std::string` | 组件、动作、消息 |
| `trace_id` / `node_id` / `instance_id` | `std::string` | 追踪与身份 |
| `capability_id` / `method` / `operation_id` / `channel_id` | `std::string` | 关联的能力与调用 |
| `error_category` | `std::string` | 错误分类标签 |
| `attrs` | `KeyValues` | 键值属性（`std::vector<std::pair<std::string, std::string>>`） |
| `identity` | `LogIdentity` | `unit` / `domain` / `module` / `source` |
| `code` / `seq` | `std::uint32_t` / `std::uint64_t` | 诊断码与序号 |
| `src` | `std::string` | 来源文件 |
| `is_raw` | `bool` | 是否为原始记录 |

### MetricType / MetricRecord

`MetricType`：`Unknown = 0`、`Gauge = 1`、`Counter = 2`、`Histogram = 3`。

`MetricValue`：`scalar`、`count`、`sum`、`minimum`、`maximum`、`bounds`、`counts`。

`MetricRecord`：`ts_us`、`name`、`type`、`value`（`MetricValue`）、`identity`（`MetricIdentity`）、`start_ts_us`、`labels`（`KeyValues`）、`seq`。

### SdkMetricSnapshot

| 字段 | 类型 | 说明 |
|------|------|------|
| `connected` | `int` | 连接状态 |
| `resolve_success` / `resolve_failure` / `resolve_cache_hits` | `std::uint64_t` | 解析计数 |
| `command_success` / `command_failure` | `std::uint64_t` | 命令计数 |
| `command_errors` | `std::map<std::string, std::uint64_t>` | 按错误码分布 |
| `channel_subscriptions` | `std::uint64_t` | 当前通道订阅数 |
| `log_counts` | `std::map<std::string, std::uint64_t>` | 按级别计数 |
| `log_records_dropped` | `std::uint64_t` | 丢弃的日志条数 |
| `ts_us` / `start_ts_us` | `std::uint64_t` | 快照时间与起点 |

## 探测与自检

### PingReport / PingSample

`PingSample`：`sequence`、`rtt_us`、`handler_us`、`shm_read_us`、`byte_count`、`probe`、`result_schema`、`result`（`std::vector<std::uint8_t>`）。

`PingReport`：`samples`、`min_us`、`max_us`、`mean_us`、`p50_us`、`p99_us`（最近秩百分位）。

`ping` 的默认超时 1000 ms，允许上限 10000 ms；负数或超上限会被拒绝。

### SelfCheckReport 与相关类型

| 枚举 | 取值 |
|------|------|
| `SelfCheckVerdict` | `Unknown=0` / `Pass=1` / `Fail=2` / `Skip=3` |
| `SelfCheckType` | `Unknown=0` / `Pbit=1` / `Cbit=2` / `Ibit=3` |
| `FaultValueKind` | `Unknown=0` / `String=1` / `Int=2` / `Float=3` / `Bool=4` |

`SelfCheckValue`：`key`、`kind`、`text`、`integer`、`number`、`boolean`。

`SelfCheckItem`：`code`、`source`、`verdict`、`severity`、`values`、`message`、`duration_ms`。

`SelfCheckReport`：`domain`、`module`、`source`、`type`、`overall`、`severity`、`items`、`checked_at_us`、`duration_ms`。

`SlotSelfCheck`：`slot_id`、`report`（`std::optional<SelfCheckReport>`）、`error`。

`RobotSelfCheck`：`overall`（默认 `Skip`）、`slots`（`std::vector<SlotSelfCheck>`）、`duration_ms`。某一槽失败不打断后续槽，整机 `overall` 为 `Fail`；一个槽都没跑则为 `Skip`。

## 观测存储

### ObsStore

| 字段 | 类型 | 说明 |
|------|------|------|
| `root` | `std::string` | 根目录 |
| `quota_percent` | 数值 | 配额使用百分比 |
| `quota_bytes` / `used_bytes` | 数值 | 配额与已用字节 |
| `directories` | `std::vector<ObsDirectory>` | 顶层目录的递归字节与文件数 |
| `freezes` | `std::vector<ObsFreeze>` | 最新 100 份冻结快照 |
| `freezes_truncated` | `bool` | 是否还有更早的冻结 |

`ObsDirectory`：`name`、`bytes`、`files`。

`ObsFreeze`：`file`、`bytes`、`modified_us`、`code`、`source`（后两个从文件名解析）。

## 事件

### EventHeader / Event

`EventHeader`：`name`、`slot_id`、`capability_id`、`sequence`、`timestamp_us`、`trace_id`、`node_id`。

`Event`：`header`、`payload`（`BytesPayload`）、`attrs`（键值对）、`level`（`LogLevel`，默认 `Info`）、`code`、`duration_ms`。

### 事件名常量

| 常量 | 线名 |
|------|------|
| `kEstopChangedEvent` | `fabot.estop.changed` |
| `kRobotStateChangedEvent` | `fabot.robot.state_changed` |
| `kConfigChangedEvent` | `fabot.config.changed` |
| `kFaultChangedEvent` | `fabot.fault.changed` |
| `kFaultsChangedEvent` | `fabot.faults.changed` |
| `kLifecycleChangedEvent` | `fabot.lifecycle.changed` |
| `kServiceStateChangedEvent` | `fabot.service.state_changed` |
| `kRegistryChangedEvent` | `fabot.registry.changed` |
| `kManagerConnectionEvent` | `fabot.manager.connection_changed` |

## 相关

- [核心类型](../usage/basics/commands-operations.md)：`Result`、`Operation`、`Channel`
- [Robot 门面](./robot.md)：这些类型由哪些方法返回
- [坐标系](./frames.md)：`Transform` 与 TF 相关类型
