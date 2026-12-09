---
title: Power
status: draft
description: C++ power interface: status and config entries only; read charge data through robot.status().
owner: fabot-core
updated: 2026-12-09
---

# Power

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/power.md) of the same name.

Power has **no** property read/write methods, no Operations and no channels. Its public surface is just the shared skeleton:

| Name | Kind | Meaning |
|------|------|---------|
| `get_slot_status` | Command | Status bag `StatusBag` |
| `health` | Command | `SlotHealth` |
| `get_lifecycle` | Command | `CapabilityLifecycleSnapshot` |
| `get_faults` | Command | The power fault bag |
| `self_check` | Command | Slot self-check |
| `get_config` / `set_config` | Command | Config domains |
| `ping` | Command | Round-trip latency, 1000 ms by default |

To read charge level, voltage, current, temperature and charging state, use the robot-wide aggregate:

```cpp
const auto status = robot.status();
const auto& p1 = status.power_1;
std::cout << p1.energy << " % " << p1.voltage << " V "
          << p1.current << " A " << p1.temperature << " C\n"
          << (p1.is_charging ? "charging" : "discharging") << '\n';
```

`fabot::power::Status` fields:

| Field | Type | Meaning |
|-------|------|---------|
| `energy` | `int32` | Charge percentage |
| `voltage` | `double` | Voltage |
| `current` | `double` | Current |
| `temperature` | `int32` | Temperature |
| `is_charging` | `bool` | Whether charging |

Dual-battery models use both `power_1` and `power_2`; single-battery models leave `power_2` empty.

:::note Why Power is so thin
The power capability declares status fields only, with no tunable parameters. Status ships with `robot.status()`, costing far less than a dedicated round trip per poll. To be notified on change, subscribe to robot-wide faults or poll `status()`.
:::

## See also

- [C++ API Reference Overview](./index.md)
