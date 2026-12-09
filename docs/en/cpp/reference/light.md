---
title: Light
status: draft
description: C++ light interface: mode, colour, brightness and animation period.
owner: fabot-core
updated: 2026-12-09
---

# Light

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/light.md) of the same name.

Light-strip mode, colour, brightness and animation period. No Operations, no channels.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `set_mode` | Command | 1000 ms | Mode + colour + period + target light |
| `set_color` | Command | 1000 ms | RGB colour |
| `set_brightness` | Command | 1000 ms | Brightness |
| `set_period` | Command | 1000 ms | Animation period in milliseconds |
| `get_status` | Command | 1000 ms | Current state `LightStatusApplied` |
| `get_state` | Command | 1000 ms | Alias of `get_status` |

```cpp
robot.light().set_color(0, 128, 255);       // RGB components
robot.light().set_brightness(0.6);

fabot::types::Rgb8 color;
color.r = 0; color.g = 128; color.b = 255;
robot.light().set_mode(fabot::light::LightMode::BREATHE, color, 2000);   // breathing, 2 s period
```

`LightMode` values: `UNKNOWN`, `OFF`, `SOLID`, `BLINK`, `BREATHE`, `RAINBOW`, `CHASE`.

`set_mode` takes mode, colour (`Rgb8`), period and target light, with the last two defaulted. It returns `LightStatusApplied`, which like Screen's holds `outcome` and `status`.

## See also

- [C++ API Reference Overview](./index.md)
