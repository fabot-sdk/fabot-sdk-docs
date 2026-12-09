---
title: 灯效示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 灯效示例

灯带模式、颜色、亮度与动画周期，入口是 `robot.light()`。

> 本页与 [Python 示例](../../python/reference/light.md) 逐项对应。接口全表见 [灯效示例](../reference/light.md)。

## 设颜色与模式

```cpp
robot.light().set_color(0, 128, 255);

fabot::types::Rgb8 color;
color.r = 255; color.g = 64; color.b = 0;
// BREATHE = 呼吸，周期 2000 ms
robot.light().set_mode(fabot::light::LightMode::BREATHE, color, 2000);
```

## 分别调亮度与周期

```cpp
robot.light().set_brightness(0.6);
robot.light().set_period(1500);
```

## 关闭

```cpp
robot.light().set_mode(fabot::light::LightMode::OFF, color);
```

`LightMode` 取值：`UNKNOWN` / `OFF` / `SOLID` / `BLINK` / `BREATHE` / `RAINBOW` / `CHASE`。

## 读状态

```cpp
const auto state = robot.light().get_status();
```

## 相关

- [灯效 Light](../reference/light.md)
- [交互](../index.md)
