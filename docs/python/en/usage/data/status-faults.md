---
title: Status, Faults & Lifecycle
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Status, Faults & Lifecycle

The SDK exposes runtime information on three levels: the **whole-robot snapshot** (`robot.status()` / `faults()`; `status()` carries the run state and a partial set of slot bags), **capability status bags** (`robot.<slot>.status()`) and **lifecycle plus health** (each slot's `lifecycle()` / `health()`). All three are **GET-only** queries with no subscription interface; changes arrive as events, see [Events & Data Channels](./events-channels.md).

## Robot-wide aggregates

| Member | Returns | Description |
|--------|---------|-------------|
| `status()` | `RobotStatus` | Run state (subclass of `RobotState`) plus `slots` and `entries` |
| `faults()` | `RobotFaults` | Fault bags aggregated per slot |
| `info(*, timeout_ms=0)` | `RobotInfo` | Robot system version is `system_version`; other fields are in [Robot Entry](../../reference/robot.md) |
| `sdk_version` | `str` | SDK version (property, not a method) |

### Run state (on `status()`)

| Field | Type | Description |
|-------|------|-------------|
| `mode` | `RobotMode` | Run mode: `Unknown` / `Idle` / `Running` / `Estopped` |
| `health` | `HealthState` | Health: `Unknown` / `Normal` / `Degraded` / `Fault` / `Fatal` |
| `root_causes` | `list[DiagnosticReason]` | Structured root causes (`code` / `source`) when health is not `Normal`; empty otherwise |
| `domains` | `list[DomainHealth]` | Per-domain health with reasons (`domain` / `health` / `reasons`), sorted by domain key |
| `revision` | `int` | State revision |
| `timestamp_us` | `int` | Time of the last state or root-cause change in microseconds |
| `source_instance_id` | `str` | Source instance id |

Convenience properties come in two groups, one per axis:

| Run mode | Health |
|----------|--------|
| `is_running` / `is_idle` / `is_estopped` | `is_normal` / `is_degraded` / `is_fault` / `is_fatal` |

Run mode and health are independent: an e-stop only moves `mode` to `Estopped` while `health` keeps being driven by faults and power-on self-test. So "e-stopped but healthy" (`mode == Estopped and health == Normal`) is a legal combination.

Robot-state changes are pushed through `robot.events.robot_state_changed`.

```python
st = robot.status()
print(st.mode.name, st.health.name)
for cause in st.root_causes:
    print(hex(cause.code), cause.source)
for domain in st.domains:
    print(domain.domain, domain.health)
print(robot.info().system_version, robot.sdk_version)
```

### Slot bags (`status().slots`)

The typed bags live on `st.slots`, not on the top level of `RobotStatus`. `slots.generation` / `slots.revision` belong to the status document; they are not the same number as the run-state `st.revision`.

| Field | Type | Description |
|-------|------|-------------|
| `generation` | `int` | Status generation |
| `revision` | `int` | Status-document revision |
| `power_1` / `power_2` | `Status \| None` | Power status bags, see [Power](../../reference/power.md) |
| `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` | `Status \| None` | Camera status bags, see [Camera](../../reference/camera.md) |
| `screen` | `Status \| None` | Screen status bag, see [Screen](../../reference/screen.md) |
| `voice` | `Status \| None` | Voice status bag, see [Voice](../../reference/voice.md) |
| `lift` | `Status \| None` | Lift status bag, see [Lift](../../reference/lift.md) |

Only capabilities that implement `status()` are decoded into these fields; a missing bag is `None`. `status().entries` still keeps the raw snapshot rows (`slot_id` / `capability_id` / `status`), including slots that are not in the table above.

## Capability status bags

Capabilities that provide `status() -> Status` (power / five cameras / screen / voice / lift):

| Capability | Status fields | Page |
|------------|---------------|------|
| `robot.power_1` / `robot.power_2` | `energy` (%) / `current` (A) / `voltage` (V) / `temperature` (°C) / `is_charging` | [Power](../../reference/power.md) |
| the five camera slots | `state` (`disconnected` / `idle` / `streaming` / `fault`) / `sync_mode` / `registration_mode` / `color_active` / `depth_active` / `infrared_active` / `imu_active` / `calibration_generation` / `temperature_c` | [Camera](../../reference/camera.md) |
| `robot.screen` | `activity`: `Activity.Idle` / `Image` / `Video` (StrEnum) | [Screen](../../reference/screen.md) |
| `robot.voice` | `activity`: `Activity.Idle` / `Listening` / `Speaking` (StrEnum) | [Voice](../../reference/voice.md) |
| `robot.lift` | `height` / `velocity` / `enabled` / `homed` / `moving` | [Lift](../../reference/lift.md) |

Other modules have no `status()`, so they have no typed bag. `status().entries` may still carry a raw row for them. Their state comes from their own queries (for example `light.get_status()`).

Status bags are GET-only: there is no `subscribe_status`. Track changes through that capability's event stream (cameras have `camera_session_changed`).

```python
st = robot.power_1.status()
print(st.energy, st.voltage, st.is_charging)

cam = robot.head_camera.status()
print(cam.state, cam.color_active, cam.temperature_c)

act = robot.screen.status().activity
if act == "idle":   # Activity is a StrEnum and compares with strings
    ...
```

## Faults

- Robot-wide query `robot.faults() -> RobotFaults`: `revision` plus one typed fault bag per slot (`faults.chassis`, `faults.left_arm`, …); per slot use `robot.<slot>.faults()`.
- Every bag has the same shape, `Faults(revision, records: list[FaultState])`, where a `FaultState` is `code` / `source` / `state` / `severity` / `timestamp_us`. `code` is a diagnostic code and `0` means no fault.
- Fault **changes** are pushed as events: `robot.events.faults_changed` (robot-wide, payload is a `RobotFaults` organized per slot) and `robot.<slot>.events.fault_changed` (payload is that slot's `Faults`).
- Fault `code` can be localized with `Catalogs`, see [Catalogs](../diagnostics/catalogs.md).

```python
faults = robot.faults()
for record in faults.chassis.records:
    print(hex(record.code), record.severity, record.timestamp_us)

def on_faults(event):
    print(event.header.timestamp_us, event.faults.revision)

token = robot.events.faults_changed.subscribe(on_faults)
```

:::note Event payload differs from the query result
The robot-wide `faults_changed` event carries a typed `RobotFaults` (bags per slot); the raw payload on the bus for the same event is a flat `RobotFaultSnapshot` (`revision` plus a record list). The typed entry does the organizing for you; only handle the flat form when decoding raw events yourself.
:::

### Redacted fault-event sample

The typed event a `robot.events.faults_changed` subscriber receives (redacted placeholder values; `severity` aligns with `HealthState`, higher is more severe):

```python
FaultsChangedEvent(
    header=EventHeader(
        name="fabot.faults.changed",
        slot_id="",
        capability_id="",
        sequence=41,
        timestamp_us=1766467200123456,   # event time, microseconds
        trace_id="6f9c2e01-...",
        node_id="fabot-manager",
    ),
    faults=RobotFaults(
        revision=7,
        chassis=Faults(
            revision=7,
            records=[
                FaultState(
                    code=0x02010001,     # domain 0x02 (chassis), module 0x01 (controller) diagnostic code
                    source="chassis.driver",
                    state=1,            # fault state bits
                    severity=2,        # maps to HealthState.Degraded
                    timestamp_us=1766467199000000,
                )
            ],
        ),
        # the other 22 slots carry empty records lists; omitted here
    ),
)
```

The raw bus payload of the same event is the flat JSON (`RobotFaultSnapshot`):

```json
{
    "revision": 7,
    "faults": [
        {
            "capability_id": "chassis",
            "instance_id": "chassis-1",
            "code": 33619969,
            "source": "chassis.driver",
            "state": 1,
            "severity": 2,
            "timestamp_us": 1766467199000000
        }
    ]
}
```

Both shapes describe the same change: the typed entry files the flat record into the matching slot bag by `capability_id`. When processing raw events, treat the flat form above as the source of truth; `instance_id` is a robot-side instance identifier — redact it as needed before display.

## Lifecycle and health

Each slot has two read-only queries:

- `robot.<slot>.lifecycle() -> CapabilityLifecycleSnapshot`: `lifecycle` / `health` / `pbit_completed` / `source_instance_id`.
- `robot.<slot>.health() -> SlotHealth`: a product-level "is it usable now" view with `is_usable` / `lifecycle` / `health` / `standing_faults` / `pbit_completed` / `source_instance_id`.

Health folds three signals: liveliness, power-on self-test (PBIT) completion and standing faults. Until PBIT completes, `health` stays `Unknown`.

`LifecycleState` (IntEnum):

| Value | Meaning |
|-------|---------|
| `Unknown` | Unknown (not projected into a descriptor) |
| `Unconfigured` | Loaded but not configured |
| `Inactive` | Configured, not active |
| `Active` | Running normally |
| `Draining` | Draining (no new work accepted) |
| `Failed` | Failed |

`HealthState` (IntEnum): `Unknown` / `Normal` / `Degraded` / `Fault` / `Fatal`.

```mermaid
stateDiagram-v2
    [*] --> Unconfigured
    Unconfigured --> Inactive
    Inactive --> Active
    Active --> Draining
    Draining --> Inactive
    Inactive --> Failed
    Active --> Failed
```

Transitions are driven by how the adapter actually runs; the diagram is the typical path. Trust the values from `lifecycle()` and the `lifecycle_changed` event. When lifecycle or health changes, `robot.<slot>.events.lifecycle_changed` fires with a `CapabilityLifecycleSnapshot`:

```python
def on_lifecycle(event):
    snap = event.lifecycle
    print(event.header.slot_id, snap.lifecycle.name, snap.health.name, snap.pbit_completed)

token = robot.left_arm.events.lifecycle_changed.subscribe(on_lifecycle)
```

On a slot without an adapter, `health()` / `lifecycle()` / `faults()` still work (they return an unconfigured snapshot: `health` is `Unknown`, `lifecycle` is `Unconfigured`), while `get_config()` and `as_adapter()` raise `AdapterUnbound`, and capability methods are dispatched and then fail or time out on the platform. Check `has_adapter` first.

## Self-check

The `health()` / `lifecycle()` / `faults()` calls above are all **read-only queries** over results the platform already computed; they drive no check. To actively verify the current state, use `self_check()`:

```python
report = robot.io.self_check()          # one slot, returns SelfCheckReport
summary = robot.self_check()            # whole robot, returns RobotSelfCheck
```

`self_check()` really executes the capability's check hooks and writes the result into the fault latch — it is more than observation, and it can change what later `health()` / `faults()` calls report. The `pbit_completed` flag in `health` reflects power-on self-test completion, which is a different thing from an IBIT you trigger. See [Self-check](../diagnostics/self-check.md).

## Related pages

- On-demand slot and robot self-checks: [Self-check](../diagnostics/self-check.md)
- Event and log subscription mechanics: [Events & Data Channels](./events-channels.md)
- Logs, metrics and flight-recorder freezing: [Logs, Metrics & Observability](../diagnostics/observability.md)
- Localized fault text: [Catalogs](../diagnostics/catalogs.md)
- Recovering from an e-stop: [Troubleshooting](../../troubleshooting.md)
