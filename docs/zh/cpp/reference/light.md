---
title: 灯效 Light
status: draft
description: C++ 灯效接口：模式、颜色、亮度与动画周期。
owner: fabot-core
updated: 2026-12-09
---

# 灯效 Light

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/light.md) 结构对应。

灯带模式、颜色、亮度与动画周期。没有 Operation，也没有通道。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `set_mode` | Command | 1000 ms | 模式 + 颜色 + 周期 + 目标灯位 |
| `set_color` | Command | 1000 ms | RGB 颜色 |
| `set_brightness` | Command | 1000 ms | 亮度 |
| `set_period` | Command | 1000 ms | 动画周期（毫秒） |
| `get_status` | Command | 1000 ms | 当前状态 `LightStatusApplied` |
| `get_state` | Command | 1000 ms | `get_status` 的别名 |

```cpp
robot.light().set_color(0, 128, 255);       // RGB 三分量
robot.light().set_brightness(0.6);

fabot::types::Rgb8 color;
color.r = 0; color.g = 128; color.b = 255;
robot.light().set_mode(fabot::light::LightMode::BREATHE, color, 2000);   // 呼吸，周期 2 秒
```

`LightMode` 取值：`UNKNOWN`、`OFF`、`SOLID`、`BLINK`、`BREATHE`、`RAINBOW`、`CHASE`。

`set_mode` 接受模式、颜色（`Rgb8`）、周期与目标灯位四个参数，后两个有默认值。返回 `LightStatusApplied`，与 Screen 一样含 `outcome` 与 `status`。

## 相关

- [C++ API 参考总览](./index.md)
