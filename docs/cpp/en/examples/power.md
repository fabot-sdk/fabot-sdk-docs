---
title: Power Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Power Example

The power capability exposes no property commands; read charge data from the `robot.status()` aggregate. The `robot.power_1()` / `robot.power_2()` entries carry only the status bag and config.

> This page pairs with the [Python example](../../python/reference/power.md). The full API table is in [Power Example](../reference/power.md).

## Read charge and charging state

```cpp
const auto status = robot.status();

const auto& p1 = status.power_1;
std::cout << p1.energy << " %  " << p1.voltage << " V  "
          << p1.current << " A  " << p1.temperature << " C\n"
          << (p1.is_charging ? "charging" : "discharging") << '\n';
```

## Dual-battery models

```cpp
const auto& p2 = status.power_2;
if (p2.energy != 0 || p2.is_charging) {
    std::cout << "power_2 " << p2.energy << " %\n";
}
```

## Low-battery monitoring

```cpp
if (robot.status().power_1.energy < 20) {
    robot.logs().warn("battery below 20%");
}
```

## Faults and lifecycle

```cpp
const auto health = robot.power_1().health();
if (!health.is_usable) {
    const auto faults = robot.power_1().get_faults();
    // look the codes up in the diagnostic reference
}
```

## See also

- [IO and Power](../reference/io.md)
- [IO and Power reference entry](../index.md): how the two entries differ
