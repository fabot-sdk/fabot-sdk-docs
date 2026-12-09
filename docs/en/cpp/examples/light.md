---
title: Light Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Light Example

Light-strip mode, colour, brightness and animation period through `robot.light()`.

> This page pairs with the [Python example](../../python/reference/light.md). The full API table is in [Light Example](../reference/light.md).

## Set colour and mode

```cpp
robot.light().set_color(0, 128, 255);

fabot::types::Rgb8 color;
color.r = 255; color.g = 64; color.b = 0;
// BREATHE with a 2000 ms period
robot.light().set_mode(fabot::light::LightMode::BREATHE, color, 2000);
```

## Tune brightness and period separately

```cpp
robot.light().set_brightness(0.6);
robot.light().set_period(1500);
```

## Turn it off

```cpp
robot.light().set_mode(fabot::light::LightMode::OFF, color);
```

`LightMode` values: `UNKNOWN` / `OFF` / `SOLID` / `BLINK` / `BREATHE` / `RAINBOW` / `CHASE`.

## Read the status

```cpp
const auto state = robot.light().get_status();
```

## See also

- [Light](../reference/light.md)
- [Interaction](../index.md)
