---
title: Status, Faults and Lifecycle
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Status, Faults and Lifecycle

Robot state has two independent axes, `mode` and `health`; slots expose status bags, fault bags and lifecycle.

> This page pairs path-for-path with the [Python page](../../../python/usage/data/status-faults.md); the content here covers the C++ SDK.

## Robot state

```cpp
const auto state = robot.state();
// state.mode   : RobotMode   (Unknown / Idle / Running / Estopped)
// state.health : HealthState (Unknown / Normal / Degraded / Fault / Fatal)
```

The two axes do not derive from each other: an `Estopped` robot can be `Fatal`, or merely `Degraded`.

`root_causes` is populated whenever `health != Normal`:

```cpp
for (const auto& reason : state.root_causes) {
    std::cout << "0x" << std::hex << reason.code << " from " << reason.source << '\n';
}
```

`domains` aggregates health per domain, which is how you locate the failing area.

## Slot health

```cpp
const auto health = robot.left_arm().health();
if (health.is_usable) {
    // lifecycle Active and health Normal / Degraded
}
```

| Field | Meaning |
|-------|---------|
| `is_usable` | Lifecycle `Active` and health `Normal` / `Degraded` |
| `lifecycle` | `LifecycleState` |
| `health` | `HealthState` |
| `standing_faults` | Standing fault count; does not affect usability |

## Lifecycle

```cpp
const auto snapshot = robot.left_arm().get_lifecycle();
// snapshot.lifecycle / snapshot.health / snapshot.pbit_completed
```

`LifecycleState`: `Unknown` / `Unconfigured` / `Inactive` / `Active` / `Draining` / `Failed`.

## Status bags

```cpp
const auto bag = robot.left_arm().get_slot_status();
```

A status bag is a GET snapshot with **no subscription entry**: GET first, then subscribe to events.

## Fault bags

Per slot: `proxy.get_faults()` returns the module's fault bag.
Robot-wide: `robot.faults()` returns `RobotFaults` aggregated per slot.

Do not confuse the two events: a slot's fault stream is `fabot.fault.changed`, while the robot-wide aggregate is `fabot.faults.changed`.

## See also

- [Self-check](../diagnostics/self-check.md): IBIT and self-check reports
- [Core Types and Enums](../../reference/types.md): every enum value
- [Events and Data Channels](./events-channels.md): subscribing to fault events

## See also
