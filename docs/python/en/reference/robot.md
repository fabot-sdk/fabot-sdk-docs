---
title: Robot Entry
status: draft
description: Complete fabot.Robot interface — connection and per-slot mixed mock, wait_ready, 23 slot proxies, e-stop / status / faults / self-check, logs / metrics / events, frames / config / services / skills / strategies / URDF / alignment / scenarios and manager entries.
owner: fabot-core
updated: 2026-12-31
---

# Robot Entry

`Robot` is the single Python SDK entry point: it connects, exposes capability proxies per slot, aggregates the robot-wide e-stop / state / faults, and provides entries for logs, metrics, events, coordinate frames, configuration, services, skills, strategies, the robot model, frame alignment and the scenario library. Connection lifecycle and options are covered in [Connection & Robot Entry](../usage/basics/connection.md).

## connect

`connect` / `from_endpoint` / `from_config` establish a connection; `close()` or the `with` block closes it.

```python
Robot.connect(host: str | None = None, port: int = 7557, options: ClientOptions | None = None, *, config: ClientConfig | None = None, wait_ready: bool = False, prefer_shm: bool = True) -> Robot
Robot.from_endpoint(ip: str, port: int, options: ClientOptions | None = None) -> Robot
Robot.from_config(config: ClientConfig | None = None, options: ClientOptions | None = None) -> Robot
Robot.from_backend(backend, options: ClientOptions | None = None) -> Robot
Robot.mock() -> MockRobot
Robot.connect(host: str | None = None, port: int = 7557, options: ClientOptions | None = None, *, config: ClientConfig | None = None, wait_ready: bool = False, mock_slots: Sequence[str], prefer_shm: bool = True) -> MockRobot
Robot.from_endpoint(ip: str, port: int, options: ClientOptions | None = None, *, mock_slots: Sequence[str]) -> MockRobot
Robot.from_config(config: ClientConfig | None = None, options: ClientOptions | None = None, *, mock_slots: Sequence[str]) -> MockRobot
Robot.from_backend(backend, options: ClientOptions | None = None, *, mock_slots: Sequence[str]) -> MockRobot
robot.is_mock_slot(slot_id: str) -> bool
robot.close() -> None
```

**Parameters**

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `host` | `str \| None` | `None` | Control-plane host; `None` uses the configured default discovery (omit it for local use) |
| `port` | `int` | `7557` | Control-plane port |
| `options` | `ClientOptions` | `None` | Timeouts and caches, see below |
| `config` | `ClientConfig` | `None` | Client identity and transport, see below; mutually exclusive with `host` |
| `wait_ready` | `bool` | `False` | When `True`, calls `wait_ready()` before returning |
| `prefer_shm` | `bool` | `True` | Keyword-only. When `True`, prefer local shared memory and fall back to the endpoint or config |
| `mock_slots` | `Sequence[str]` | omitted | Keyword-only. A non-empty list runs those slots on the local mock and the factory returns `MockRobot` |

Passing both `host` and `config` raises `TypeError`. `from_endpoint` is the explicit-endpoint spelling; `from_backend` plugs in a custom transport backend (advanced); `mock()` returns a `MockRobot` needing no robot, see [Mock Testing](../examples/mock.md). When the SDK and the robot control plane run on the same host, call `Robot.connect()` with no address and the default configuration discovers the endpoint.

`ClientConfig` (identity and transport):

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `client_id` | `str` | `"fabot_sdk"` | Client identifier |
| `zenoh_config_file` | `str` | `""` | Custom transport config file |
| `auth_token` | `bytes` | `b""` | Auth token |

`ClientOptions` (timeouts and caches):

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `resolve_timeout_ms` | `int` | `1000` | Slot resolution timeout in ms, also the per-slot `wait_ready` budget |
| `command_timeout_ms` | `int` | `3000` | Default Command timeout in ms |
| `resolve_cache_ttl_ms` | `int` | `30000` | Resolution cache lifetime in ms |
| `resolve_cache_capacity` | `int` | `256` | Resolution cache capacity |
| `completion_executor` | — | `None` | Executor for async completion callbacks |
| `channel_renew_threads` | `int` | `2` | Workers renewing channel leases (client-wide) |
| `preview_host` | `str` | `""` | Router host recorded by `from_endpoint`, used to rewrite loopback preview URIs |

Factories block until the connection is up and raise `FabotError` on failure; calling them (or `close()`) from an event callback (the SDK I/O thread) raises `ClientThreadError`. `close()` closes every subscription and the connection; the `with` block closes on exit.

```python
from fabot import Robot

# Local use: no address, discovered from the default configuration
with Robot.connect() as robot:
    robot.wait_ready()
    print(robot.sdk_version, robot.info().system_version)

# Explicit endpoint: loopback address plus the control-plane port
robot = Robot.connect("127.0.0.1", 7557)
```

### Mixing a live robot with a local mock

`mock_slots` is a keyword-only argument of `connect`, `from_endpoint`, `from_config` and `from_backend`. A non-empty sequence of slot ids makes those factories return `MockRobot`. Omitting the argument, or passing an empty sequence, returns `Robot`.

Listed slots answer only through local mock callbacks. Every other slot, plus skills, services and robot-wide queries such as `info()`, stay on this live connection. The returned `MockRobot` types every slot property as the matching mock proxy; only listed slots accept `on_*`. `is_mock_slot(slot_id)` is `True` for a listed slot and `False` for any other id, including an unknown one.

Each id has to be one of the 23 slots; anything else raises `ValueError` (`unknown mock slot: ...`). Passing a bare string also raises `ValueError` (`mock_slots must be a sequence of slot IDs`).

Register an `on_<method>` hook before calling a listed slot. A call with no hook fails as `NotFound` and the message contains `is not stubbed`. On `Robot.mock()`, a missing hook still returns the default shell. Assigning a hook on a slot that was not listed raises `ValueError` (`<slot_id> is not a mock slot`). After the live connection drops, listed slots keep answering from their local hooks. `close()` closes the live connection and cancels mock Operations still running on those slots.

```python
with Robot.connect("127.0.0.1", mock_slots=["right_gripper"]) as robot:
    print(robot.is_mock_slot("right_gripper"))   # True
    robot.right_gripper.on_get_opening = lambda: 0.25
    print(robot.right_gripper.get_opening())     # 0.25, local hook
    print(robot.left_gripper.get_opening())      # live robot
```

Hook spelling is in [Mock Testing](../usage/testing/mock.md).

## wait_ready

`wait_ready(slots=None)` blocks until the given slots (all by default) are usable.

```python
wait_ready(slots: Sequence[str] | None = None) -> None
```

**Parameters**

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `slots` | `Sequence[str]` | `None` | Slot ids to wait for; `None` means all 23 slots |

It reads the current slot configuration and blocks resolving each target slot that is **enabled, essential and has an adapter bound**. Unbound, disabled or non-essential slots are skipped. The per-slot budget comes from `ClientOptions.resolve_timeout_ms`, and a failed resolution raises.

```python
robot.wait_ready()                       # every bound slot
robot.wait_ready(["left_arm", "io"])     # only these slots
```

## slots

Capabilities are exposed as read-only properties, 23 in total; `robot.slots` returns all proxies as `dict[str, object]`.

| Slot property | Capability | Page |
|---------------|------------|------|
| `body` | `body` | [Body](./body.md) |
| `left_arm` / `right_arm` | `arm` | [Arm](./arm.md) |
| `left_hand` / `right_hand` | `hand` | [Hand](./hand.md) |
| `left_gripper` / `right_gripper` | `gripper` | [Gripper](./gripper.md) |
| `head` | `head` | [Head](./head.md) |
| `chassis` | `chassis` | [Chassis](./chassis.md) |
| `power_1` / `power_2` | `power` | [Power](./power.md) |
| `io` | `io` | [IO](./io.md) |
| `motion` | `motion` | [Motion](./motion.md) |
| `arms` | `arms` | [Arms](./arms.md) |
| `head_camera` / `chest_camera` / `waist_camera` | `camera` | [Camera](./camera.md) |
| `left_wrist_camera` / `right_wrist_camera` | `camera` | [Camera](./camera.md) |
| `screen` | `screen` | [Screen](./screen.md) |
| `light` | `light` | [Light](./light.md) |
| `voice` | `voice` | [Voice](./voice.md) |
| `lift` | `lift` | [Lift](./lift.md) |

Shared members of every slot proxy:

| Member | Description |
|--------|-------------|
| `slot_id` | Slot id |
| `handle` | Slot handle `SlotHandle` (resolved lazily; raises on failure) |
| `events` | Typed event entry for the slot |
| `health()` | Current health as `SlotHealth` |
| `lifecycle()` | `CapabilityLifecycleSnapshot` (`lifecycle` / `health` / `pbit_completed` / `source_instance_id`) |
| `faults()` | Current fault bag `Faults` |
| `self_check(...)` | Run this slot's self-check on demand, returns `SelfCheckReport`; writes the fault latch, see [Self-check](../usage/diagnostics/self-check.md) |
| `ping(...)` | Runtime round-trip probe returning `PingReport` |
| `has_adapter` | Whether an adapter is bound (read-only property) |
| `as_adapter(adapter_type)` | Typed adapter view under `fabot.adapters` |
| `get_config()` / `set_config()` / `edit_config()` | Adapter config-domain access, see [Configuration](../examples/configuration.md) |

Capability methods still get dispatched on a slot without an adapter (the platform then fails or times out), while `as_adapter()` and `get_config()` raise `AdapterUnbound` (a `NotFound`); check `has_adapter` first. `as_adapter` requires `adapter_type` to expose `ADAPTER_ID` (otherwise `TypeError`); an unbound slot raises `AdapterUnbound`, and a mismatched adapter raises `AdapterMismatch`.

```python
if robot.left_arm.has_adapter:
    print(robot.left_arm.get_joint().positions)

from fabot.adapters import Arm

arm = robot.left_arm.as_adapter(Arm)
```

## estop

`robot.estop` provides `engage` / `release` / `status`, all returning the latest `EstopState`; `is_asserted` is a shortcut for `status().asserted`.

```python
robot.estop.engage(reason: str = "", source: str = "") -> EstopState
robot.estop.release(reason: str = "", source: str = "") -> EstopState
robot.estop.status() -> EstopState
robot.estop.is_asserted -> bool
```

**Parameters** (`engage` / `release`)

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `reason` | `str` | `""` | Why the e-stop was engaged or released |
| `source` | `str` | `""` | Source identifier |

**`EstopState` fields**

| Field | Type | Description |
|-------|------|-------------|
| `asserted` | `bool` | Whether the e-stop is latched |
| `revision` | `int` | State revision |
| `asserted_at_us` / `cleared_at_us` | `int` | Last engage / release timestamps in microseconds |
| `reason` | `str` | Reason |
| `source_id` | `str` | Source id |

`engage` latches the robot-wide e-stop so `robot.status().mode` becomes `RobotMode.Estopped` (`robot.status().is_estopped` is `True`); `release` clears the latch. Changes are pushed through `robot.events.estop_changed`. Recovery: after confirming the site is safe call `release`, check `robot.status()`, and inspect `robot.faults()` for faults recorded while stopped.

```python
state = robot.estop.engage(reason="safety check")
print(state.asserted, state.reason)

robot.estop.release(reason="check done")
print(robot.estop.status().asserted)
```

## status / faults / info

The whole-robot snapshot is `status()`: one query returns the run state together with a partial set of slot status bags. Faults stay on `faults()`. The robot system version is `info().system_version`; the SDK version is the `sdk_version` property (not a call). These are active queries with no subscription interface; changes arrive as events. See [Status, Faults & Lifecycle](../usage/data/status-faults.md).

| Member | Returns | Description |
|--------|---------|-------------|
| `status()` | `RobotStatus` | Run state, plus `slots` bags and raw `entries` |
| `faults()` | `RobotFaults` | Current faults aggregated per slot |
| `info(*, timeout_ms: int = 0)` | `RobotInfo` | System version, nameplate, bill of materials, wiring and model manifest |
| `sdk_version` | `str` | SDK version (property; do not call it) |

`RobotStatus` subclasses `RobotState`. The run-state fields sit directly on the return value:

| Field | Type | Description |
|-------|------|-------------|
| `mode` | `RobotMode` | `Unknown` / `Idle` / `Running` / `Estopped` |
| `health` | `HealthState` | `Unknown` / `Normal` / `Degraded` / `Fault` / `Fatal` |
| `root_causes` | `list[DiagnosticReason]` | Structured causes (`code` / `source`) when health is not `Normal`; empty otherwise |
| `domains` | `list[DomainHealth]` | Per-domain health and reasons (`domain` / `health` / `reasons`), sorted by domain key |
| `revision` | `int` | Run-state revision |
| `timestamp_us` | `int` | Time of the last state or root-cause change (µs) |
| `source_instance_id` | `str` | Source instance id |
| `slots` | `SlotStatuses` | Decoded status bags for some slots |
| `entries` | `list[RobotStatusEntry]` | Raw slot rows from the snapshot |

Convenience properties: `is_running` / `is_idle` / `is_estopped` (from `mode`), `is_normal` / `is_degraded` / `is_fault` / `is_fatal` (from `health`). Mode and health are independent axes: an e-stop only changes `mode`, while `health` stays driven by faults and self-test.

`SlotStatuses` carries `generation` / `revision` and optional typed bags: `power_1` / `power_2` / `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` / `screen` / `voice` / `lift`. Only capabilities that provide `status()` are decoded into these fields; a missing bag is `None`. `RobotStatus.revision` is the run-state revision; `slots.revision` is the status-document revision. They are not the same number.

`RobotStatusEntry` is `slot_id` / `capability_id` / `status` (`StatusBag | None`). `entries` keeps the raw rows from the snapshot, including slots that were not decoded into `slots`.

`RobotFaults`: `revision` plus 23 slot fault bags (`body` / `left_arm` / `right_arm` / `left_hand` / `right_hand` / `left_gripper` / `right_gripper` / `head` / `chassis` / `power_1` / `power_2` / `io` / `motion` / `arms` / `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` / `screen` / `light` / `voice` / `lift`), each holding `revision` and `records: list[FaultState]`.

`RobotInfo` fields:

| Field | Type | Description |
|-------|------|-------------|
| `system_version` | `str` | Robot system version |
| `capabilities` | `dict[str, CapabilityInfo]` | Slot to capability info. `CapabilityInfo` is `type: str` and `identity: dict[str, str]` |
| `nameplate` | `Nameplate \| None` | Nameplate; `None` when absent |
| `bom` | `BillOfMaterials \| None` | Bill of materials |
| `wiring` | `Wiring \| None` | Wiring |
| `urdf` | `UrdfInfo \| None` | `path` (optional), `hash` (XML SHA-256), `snapshot` (combined XML + assets digest), `model_id`, `source`, `execution_mode`, `consistency`, `config_digest`, `complete` |
| `xacro` | `XacroInfo \| None` | `path: str` |
| `mesh` | `MeshInfo \| None` | `dirs: list[str]` |

`Nameplate` always has `version: int` and `id` / `manufacturer` / `model` / `serial` (`str`). Optional fields are `variant` / `product_version` / `product_name` / `equipment_name` / `hardware_revision` / `batch_id` / `manufactured_on` (`str | None`), `mass_kg: float | None` and `rated_input: str | None`. `BillOfMaterials` is `version: int`, `robot_id: str` and `parts: dict[str, HardwarePart | None]`. Every `HardwarePart` field may be absent: `part_number` / `manufacturer` / `model` / `serial_number` / `revision` / `lot_number`. `Wiring` is `version: int`, `robot_id: str` and `connections: list[WiringConnection]`. `WiringConnection` has `source` / `port` / `type` (`str`), optional `local_ip` / `serial_port` / `interface`, and `devices: list[WiringDevice]`. `WiringDevice` has `part: str` plus optional `port` / `channel` / `ip` (`str | None`) and `address: int | None`.

```python
st = robot.status()
print(st.mode.name, st.health.name)
for cause in st.root_causes:
    print(cause.code, cause.source)
if st.slots.power_1 is not None:
    print(st.slots.generation, st.slots.power_1.energy)
if st.slots.screen is not None:
    print(st.slots.screen.activity)

faults = robot.faults()
print(faults.revision, faults.chassis.records)

print(robot.info().system_version, robot.sdk_version)
```

## self_check

Whole-robot self-check: runs one slot self-check on every slot that is currently **enabled and has an adapter bound**, in robot-spec order, and summarises the result as `RobotSelfCheck`. Unlike the read-only `status()` / `faults()`, it really executes the check hooks and writes the fault latch. Full explanation in [Self-check](../usage/diagnostics/self-check.md).

```python
self_check(timeout_ms: int = 0, *, timeout: float | None = None) -> RobotSelfCheck
```

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `timeout_ms` | `int` | `0` | Hook budget in milliseconds; `0` uses the platform default. Negative values and values above `25000` raise `ValueError` |
| `timeout` | `float \| None` | `None` | Same budget in seconds; overrides `timeout_ms` when not `None` |

`timeout_ms` is the **hook budget**, not the total RPC time: with `0` the RPC waits 10 seconds, and with a positive `n` it waits `n + 5000` milliseconds.

`RobotSelfCheck`:

| Field | Type | Description |
|-------|------|-------------|
| `overall` | `SelfCheckVerdict` | Overall verdict |
| `slots` | `list[SlotSelfCheck]` | One entry per participating slot, in spec order |
| `duration_ms` | `int` | Elapsed time for the round in milliseconds |

`SlotSelfCheck`: `slot_id` / `report` (`SelfCheckReport | None`, `None` when the RPC failed) / `error` (RPC failure reason).

Overall rules: `Skip` when nothing ran; `Fail` when any slot RPC errored or its `report.overall` is neither `Pass` nor `Skip`; otherwise `Pass`. One failing slot does not stop the rest. Skills and services never participate.

The participating set differs from `wait_ready()`: a slot here need not be `essential`, only enabled and adapter-bound.

```python
summary = robot.self_check()
print(summary.overall.name, summary.duration_ms)
for slot in summary.slots:
    if slot.error:
        print(slot.slot_id, "failed:", slot.error)
    else:
        print(slot.slot_id, slot.report.overall.name)
```

## events

`robot.events` subscribes to robot-wide events and can publish custom events onto the bus.

```python
robot.events.subscribe(callback, *, name: str | None = None, slot: str | None = None, on_error=None) -> SubscriptionToken
robot.events.emit(event_or_name, payload=None, *, level=..., attrs=None, slot: str = "", capability_id: str = "", code: int = 0, duration_ms: int = 0, trace_id: str = "", ts_us: int = 0) -> None
```

**Parameters** (`subscribe`)

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `callback` | `Callable[[Event], None]` | (required) | Receives the raw `Event`; decode with `matches()` / `from_event()` |
| `name` | `str` | `None` | Only this event name |
| `slot` | `str` | `None` | Only this slot |
| `on_error` | — | `None` | Delivery error callback; without it errors are raised on the callback thread |

Typed entries (each pushes a single event type):

| Entry | Event type | Payload |
|-------|------------|---------|
| `estop_changed` | `EstopChangedEvent` | `estop`: `EstopState` |
| `robot_state_changed` | `RobotStateChangedEvent` | `robot_state`: `RobotState` |
| `registry_changed` | `RegistryChangedEvent` | `registry`: `RegistryEvent` (`registry_revision` / `capability_id`) |
| `config_changed` | `ConfigChangedEvent` | `config`: `ConfigState` |
| `operation_changed` | `OperationChangedEvent` | `operation` (dict) |
| `workload_changed` | `WorkloadChangedEvent` | `workload` (dict) |
| `service_state_changed` | `ServiceStateChangedEvent` | `service_state`: `ServiceState` (`is_running` / `is_ready` helpers) |
| `faults_changed` | `FaultsChangedEvent` | `faults`: `RobotFaults` (typed bags per slot) |
| `reset_pressed` | `ResetPressedEvent` | `reset_pressed`: `ResetPressed` (`chip: str` / `line: int`). Long press of the robot-wide reset button; event name `fabot.reset.pressed` |
| `sdk_connected` | `SdkConnectedEvent` | `sdk_connected`: `SdkConnected`. Event name `fabot.sdk.connected` |
| `sdk_disconnected` | `SdkDisconnectedEvent` | `sdk_disconnected`: `SdkDisconnected`. Event name `fabot.sdk.disconnected` |
| `model_changed` | Model change stream | `robot.events.model_changed.subscribe(cb, on_error=...)` receives `ModelChanged` (snapshot, source, consistency, reason); see [urdf](#urdf) |

Every event carries `EventHeader` (`name` / `slot_id` / `capability_id` / `sequence` / `timestamp_us` / `trace_id` / `node_id`). Subscriptions return a `SubscriptionToken`; `token.close()` unsubscribes, and `robot.close()` closes them all. Callbacks run on the SDK I/O thread: keep them short and never call blocking APIs.

```python
def on_estop(event):
    print(event.header.timestamp_us, event.estop.asserted, event.estop.reason)

token = robot.events.estop_changed.subscribe(on_estop)
# ...
token.close()
```

Note that the `faults_changed` payload differs from `faults()`: the event carries typed `RobotFaults` bags per slot while the raw bus payload is a flat `RobotFaultSnapshot`. See [Events & Data Channels](../usage/data/events-channels.md).

`SdkConnected` carries the `SdkIdentity` fields plus `manager_instance_id: str` and `revision: int`. `SdkDisconnected` inherits those and adds `reason: str`, `last_seen_at_us: int` and `duration_ms: int`. The identity fields match a session row from `sdk_sessions()`; see [manager](#manager) below. Import `SdkConnectedEvent` and `SdkDisconnectedEvent` from `fabot.core`.

## logs

`robot.logs` subscribes to live structured logs, and emits custom logs plus freeze requests. History is a separate query on the observability collector.

```python
robot.logs.subscribe(callback, min_level: LogLevel = LogLevel.Info, *, slot: str | None = None, on_error=None) -> SubscriptionToken
robot.logs.emit(log, *, level: LogLevel = LogLevel.Info, action: str = "custom", component: str = "", slot: str = "", attrs=None, trace_id: str = "", unit: str = "", domain: str = "", module: str = "", source: str = "", code: int = 0, ts_us: int = 0) -> None
robot.logs.debug(message: str, **kwargs) -> None
robot.logs.info(message: str, **kwargs) -> None
robot.logs.warn(message: str, **kwargs) -> None
robot.logs.error(message: str, **kwargs) -> None
robot.logs.freeze(reason: str = "", *, code: int = 0, source: str = "", attrs=None) -> None
```

| Member | Description |
|--------|-------------|
| `subscribe(...)` | Live log stream. `min_level` is `LogLevel.Debug` / `Info` / `Warn` / `Error`, default `Info`; `slot` narrows to one slot; `on_error` is the delivery-error callback |
| `emit(...)` | Publishes one `LogRecord`, a batch, or a plain string; `debug` / `info` / `warn` / `error` are level wrappers |
| `freeze(...)` | Asks the observability side to freeze the flight recorder. `reason` / `code` / `source` / `attrs` go on the freeze request |

History is not on `robot.logs`. Use `robot.services.obs_collector.query_logs(*, unit: str = "", slot: str = "", min_level: str = "", limit: int = 200, timeout_ms: int = 10000) -> list[LogRecord]`. `min_level` is a string; an empty string does not filter by level. Returned records use the collector object field names (`tsUs` / `traceId` / `message` / `code`), which differ from the `LogRecord` dataclass delivered to `subscribe`. See [Logs, Metrics & Observability](../usage/diagnostics/observability.md).

The `LogRecord` delivered to `subscribe` includes `ts_us` / `level` / `component` / `action` / `message` / `trace_id` / `node_id` / `instance_id` / `capability_id` / `method` / `operation_id` / `channel_id` / `error_category` / `attrs` / `identity` (`unit` / `domain` / `module` / `source`) / `code` / `src` / `seq` / `is_raw`.

```python
from fabot.core import LogLevel

token = robot.logs.subscribe(lambda r: print(r.level, r.message), min_level=LogLevel.Warn)
robot.logs.info("application started", component="app", domain="integration")
recent = robot.services.obs_collector.query_logs(limit=50)
token.close()
```

## metrics

`robot.metrics` subscribes to metrics, reads the SDK's own counters and emits custom metrics.

```python
robot.metrics.subscribe(callback, *, name=None, unit=None, on_error=None) -> SubscriptionToken
robot.metrics.snapshot() -> SdkMetricSnapshot
robot.metrics.records() -> list[MetricRecord]
robot.metrics.emit(metric, value=None, *, metric_type=..., labels=None, unit=..., domain=..., module=..., source=..., ts_us=..., start_ts_us=...) -> None
robot.metrics.gauge(name: str, value, **kwargs) -> None
robot.metrics.counter(name: str, value, *, start_ts_us: int = 0, **kwargs) -> None
robot.metrics.histogram(name: str, *, count=..., sum=..., minimum=..., maximum=..., bounds=..., counts=..., samples=None, start_ts_us=..., **kwargs) -> None
```

| Member | Description |
|--------|-------------|
| `subscribe(...)` | Metric stream filtered by `name` / `unit` |
| `snapshot()` | SDK counters (connections, resolution, commands, subscriptions, logs, …) |
| `records()` | The same counters projected into `MetricRecord` objects for forwarding |
| `gauge` / `counter` / `histogram` | Emit the three metric kinds; `histogram` accepts a sample list and buckets it for you |

`SdkMetricSnapshot` fields: `connected` / `resolve_success` / `resolve_failure` / `resolve_cache_hits` / `command_success` / `command_failure` / `command_errors` (per error category) / `channel_subscriptions` / `log_counts` (per level) / `log_records_dropped` / `ts_us` / `start_ts_us`. `connected` is the current reading (gauge); everything else is cumulative since process start (counter).

```python
robot.metrics.gauge("app.queue.depth", 3, unit="count")
robot.metrics.counter("app.jobs.done", 1)
robot.metrics.histogram("app.job.ms", samples=[12.0, 18.5, 41.0], unit="ms")

snap = robot.metrics.snapshot()
print(snap.connected, snap.command_success, snap.command_errors)
```

## frames

`robot.frames` returns a `FrameSystem`: in-process frame queries and transforms fed by the shared-memory coordinate tree the robot publishes, with no ROS dependency.

```python
robot.frames.lookup(target: str, source: str, stamp_ns: int = 0) -> Transform3d
robot.frames.can_transform(target: str, source: str, stamp_ns: int = 0) -> bool
robot.frames.wait_for_transform(target: str, source: str, timeout: float = 1.0, *, timeout_s: float | None = None) -> Transform3d
robot.frames.list_frames() -> list[str]
robot.frames.transform(entity, target_frame: str, child_frame: str = "")
robot.frames.transform_pose(pose, target_frame, *, end_frame="", current_end_frame="", stamp_ns=0)
robot.frames.transform_points(points, target_frame: str, source_frame: str, stamp_ns: int = 0)
robot.frames.set_frame(parent: str, child: str, transform, authority: int = 3, persist: bool = False) -> None
robot.frames.set_tool(side: str, parent: str, tool: str, transform) -> None
robot.frames.scoped_frame(parent: str, child: str, transform, authority: int = 4)
robot.frames.to_mermaid() -> str
```

**Parameters** (`lookup` / `can_transform`)

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `target` | `str` | (required) | Target frame name |
| `source` | `str` | (required) | Source frame name |
| `stamp_ns` | `int` | `0` | Query time in ns; `0` means latest |

Frame names follow `^[a-z][a-z0-9_]*(/[a-z][a-z0-9_]*)*$` with length 1–127. Failures raise subclasses of `FrameError`: `FrameNotFoundError` (unknown name), `FrameConnectivityError` (disconnected trees), `FrameCycleError`, `FrameAuthorityError`, `InvalidFrameNameError`, `FrameTimeoutError`, and others.

Well-known names live on `fabot.frames.Frame`: `BASE_LINK` / `BASE_FOOTPRINT` / `ARM_BASE` / `ODOM` / `MAP` / `LEFT_EEF` / `RIGHT_EEF` / `HEAD_EEF`.

```python
from fabot.frames import Frame, Transform3d

tf = robot.frames.wait_for_transform(Frame.BASE_LINK, "head_camera_color_optical")
print(tf.target_frame, tf.source_frame, tf.position, tf.euler_rpy)

pose_in_map = robot.frames.transform(robot.left_arm.get_pose(), Frame.MAP)
points = robot.frames.transform_points([[0.0, 0.0, 1.0]], "base_link", "map")
print(robot.frames.to_mermaid())
```

Full algebra (`Transform3d` composition, inverse, interpolation, applying to points / vectors / twists / wrenches), `TransformBuffer` and caching semantics are in [Frames & Transforms](./frames.md); matrix and deprojection helpers are in [Frames API](./frames.md).

## configuration / connection / services / skills

Remaining robot-wide entries:

| Entry | Description |
|-------|-------------|
| `robot.configuration` | Whole-robot config read/write (`get()` / `apply()`), `RobotConfig` / `SlotBinding`, and `motion` / `camera` forwarding; see [Robot Configuration (Configuration)](./configuration.md) |
| `robot.connection` | Connection state query and subscription (`is_connected()` / `connected` / `subscribe()`) |
| `robot.services` | Platform service handles (including `obs_collector` / `urdf` / `kinematics` / `xrt`), see [Platform Services](../usage/configuration/services.md); API in [Platform Services Overview](./services/index.md) · [`robot.services.inex`](./services/inex.md), [`media`](./services/media.md), [`mediamtx`](./services/mediamtx.md), [`rmw_zenohd`](./services/rmw_zenohd.md), [`time_sync`](./services/time_sync.md), [`vr_video`](./services/vr_video.md) |
| `robot.environments` | Runtime environment config (currently `ros2`), config only, see [Platform Services](../usage/configuration/services.md); API in [Runtime Environment](./services/ros2_environment.md) |
| `robot.strategies` | Strategy entry; currently `recovery_strategy`. See [Platform Services Overview](./services/index.md) |
| `robot.skills` | Skill handles (`frame_align` / `voice_aiui` / `joystick_teleop` / `vr_teleop` / `dataset_record`), see [Skills & Extensions](../usage/configuration/skills.md); API in [Skills Overview](./skills/index.md) |
| `robot.urdf` | Load the current robot model on demand; see below |
| `robot.kinematics` | Read-only kinematics and trajectory preview shortcut; see [Kinematics Service (Kinematics)](./services/kinematics.md) |
| `robot.scenarios` | Versioned scenario library and confirmed deployments; see [Scenarios](./scenarios.md) |
| `robot.manager` | Supervisor summary, online sessions, unit and whole-deployment control; see [Manager](./manager.md) |

### configuration

`robot.configuration` provides CAS-committed `get()` / `apply(patch)` whole-robot configuration (`RobotConfig` / `SlotBinding` and skill/service/strategy switches), plus `configuration.motion` (`plan` / `settings` / `stage` / `apply`) and `configuration.camera` (`orbbec_launch_files`) forwarding directly to the host service. See [Robot Configuration (Configuration)](./configuration.md) for full signatures and types.

## ping / freeze

`ping` measures runtime round-trip latency; `freeze` asks the observability side to snapshot the flight recorder (`logs.freeze()` is the same thing).

```python
robot.ping(payload: bytes = b"", count: int = 1, timeout_ms: int = 1000, *, timeout: float | None = None) -> PingReport
robot.freeze(reason: str = "", *, code: int = 0, source: str = "", attrs=None) -> None
```

**Parameters** (`ping`)

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `payload` | `bytes` | `b""` | Payload bytes, useful for measuring latency with large messages |
| `count` | `int` | `1` | Number of samples |
| `timeout_ms` | `int` | `1000` | Per-probe timeout in ms; `timeout` is the seconds spelling |

`PingReport` gives `samples` (each with `sequence` / `rtt_us` / `handler_us` / `shm_read_us` / `byte_count` / `probe` / `result_schema` / `result`) plus `min_us` / `max_us` / `mean_us` / `p50_us` / `p99_us`. Slot proxies carry the same `ping`, scoped to that slot.

`PingReport` / `PingSample` are not in the `fabot.core` export list; import them from `fabot.core.types` when you need the annotations:

```python
from fabot.core.types import PingReport
```

## strategies

`robot.strategies` is the strategy entry. The public strategy today is the attribute `robot.strategies.recovery_strategy` (`RecoveryStrategy`). This page only shows how to reach it; deployment and management are in [Platform Services Overview](./services/index.md).

## urdf

`robot.urdf` returns a `UrdfClient` for reading model manifests, pinning immutable snapshots, prefetching/caching meshes by role, and mapping slot joint feedback to URDF joint names.

```python
info = robot.urdf.info(source="auto")         # Manifest only (no XML or mesh download)
model = robot.urdf.load(
    source="auto",                            # "auto" | "runtime" | "installed"
    prefetch_roles={"visual"},                # visual / collision / both / material / texture
    cache_dir="cache",                        # Optional disk cache; default 256 MiB memory cache
)
model.prefetch(roles={"collision"}, max_concurrency=4)
angles = model.joint_positions("left_arm", feedback.positions)  # Up to 8 mimic levels
blob = model.read_asset("assets/link.stl")
written = model.export_to("/tmp/robot-urdf")  # -> Path of the written robot.urdf
```

`load()` also accepts `timeout` (seconds), `max_bytes`, and `cancel: threading.Event`, retrying up to twice if the snapshot rolls during prefetch. A returned `UrdfModel` stays pinned to its snapshot; reload on `snapshot_expired`. It subclasses `Manifest` and exposes `xml`, `hash`, `snapshot`, `model_id`, `root_link`, `source`, `execution_mode`, `consistency`, `config_digest`, `complete`, `left_eef`, `right_eef`, `has_collision_geometry`, `floating_base`, `recommended_world_frame`, `joints`, `resources`, and `asset_paths`. Compare `info.urdf.snapshot` with `model.snapshot` across calls. See [Model Service (Urdf)](./services/urdf.md).

## kinematics

`robot.kinematics` is a shortcut to `robot.services.kinematics` for read-only forward/inverse kinematics, motion limits, collision checks, and trajectory validation without acquiring control locks. See [Kinematics Service (Kinematics)](./services/kinematics.md).

## scenarios

Use [Scenarios](./scenarios.md) to inspect (`list`, `current`, `get`), edit (`create`, `update`, `remove`) and deploy (`activate`, `restore`) scenes over a non-mock connection.

## manager

See [workload and modules](./manager.md#workload) for runtime control. Robot events `operation_changed` and `workload_changed` report operation progress and workload state changes.

`robot.manager` is the supervisor control surface, offering manager summaries (`snapshot`), online SDK sessions (`sdk_sessions`), single-unit control (`status` / `start` / `stop` / `restart` / `reload` / `reprobe`), and whole-deployment lifecycle (`runtime` / `start` / `stop` / `restart` / `result`). See [Manager](./manager.md) for full signatures, thread-safety rules, and types.

## Observability store

The store snapshot lives on the observability collector, not on a separate `Robot` entry:

```python
robot.services.obs_collector.get_store(*, timeout_ms: int = 10000) -> ObsStore
```

Fields are in the "Observability store" section of [Logs, Metrics & Observability](../usage/diagnostics/observability.md); quota and retention are in [ObsCollector](./services/obs_collector.md).

## environments

`robot.environments` reads and writes runtime environment config; currently only `ros2` (`Ros2EnvironmentHandle`: `get_config()` / `set_config()` / `edit_config()`). The difference from `robot.services.ros2` is explained in [Platform Services](../usage/configuration/services.md).

## See Also

- [Robot Configuration (Configuration)](./configuration.md): `RobotConfig` / `SlotBinding` and motion/camera forwarding
- [Scenarios](./scenarios.md): versioned scenario library and two-phase confirmed deployments
- [Manager](./manager.md): supervisor summary, online sessions, unit and whole-deployment control
- [Connection & Robot Entry](../usage/basics/connection.md): connection lifecycle, timeouts and transport options
- [Reference Overview](./index.md): 23 capability slots, skills and platform services
- [Skills Overview](./skills/index.md) / [Platform Services Overview](./services/index.md)
- [C++ Robot Entry](../../cpp/reference/robot.md)
