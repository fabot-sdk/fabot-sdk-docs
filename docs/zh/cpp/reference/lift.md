---
title: 升降柱 Lift
status: draft
description: C++ 升降柱接口：高度读写、绝对与相对运动、回零、高度点与伺服。
owner: fabot-core
updated: 2026-12-09
---

# 升降柱 Lift

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/lift.md) 结构对应。

高度读写、绝对 / 相对运动、回零与伺服。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_height` | Command | 1000 ms | `LiftState` |
| `get_enable` / `set_enable` | Command | 1000 / 3000 ms | 使能 |
| `get_velocity_limit` / `set_velocity_limit` | Command | 1000 ms | 速度上限 |
| `get_acceleration_limit` / `set_acceleration_limit` | Command | 1000 ms | 加速度上限 |
| `get_jerk_limit` / `set_jerk_limit` | Command | 1000 ms | jerk 上限 |
| `get_default_duration` / `set_default_duration` | Command | 1000 ms | 缺省时长 |
| `servo_height` | Command | 1000 ms | 高度伺服 |
| `stop` | Command | 2000 ms | 停止 |
| `set_height_zero` | Command | 2000 ms | 设零点 |
| `get_height_points` | Command | 1000 ms | 高度点列表 |
| `save_height_point` | Command | 2000 ms | 保存高度点 |
| `delete_height_point` | Command | 2000 ms | 删除高度点 |
| `move_height` | Operation | — | 绝对高度，`HeightMove` |
| `move_height_relative` | Operation | — | 相对高度 |
| `move_home` | Operation | — | 回零，`HomeMove` |
| `move_height_point` | Operation | — | 去命名高度点，`HeightPointName` |
| `height` | Channel | — | 高度流 |

Operation 类：`MoveHeightOperation`、`MoveHeightRelativeOperation`、`MoveHomeOperation`、`MoveHeightPointOperation`。

Channel 类：`HeightChannel`。

## 相关

- [C++ API 参考总览](./index.md)
