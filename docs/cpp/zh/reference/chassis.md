---
title: 底盘 Chassis
status: draft
description: C++ 底盘接口：速度伺服、位姿与站点导航、驻停 / 锁止 / 暂停。
owner: fabot-core
updated: 2026-12-09
---

# 底盘 Chassis

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/chassis.md) 结构对应。

速度伺服、地图导航、站点导航与驻停 / 锁止。**默认超时多为 3000 ms**，比上肢长。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_pose` | Command | 3000 ms | `Pose2d` |
| `set_pose` | Command | 5000 ms | 重设位姿 |
| `get_twist` | Command | 3000 ms | `Twist2d` |
| `get_stage` | Command | 3000 ms | 导航阶段 `ChassisStage` |
| `get_odometer` | Command | 3000 ms | 累计里程 `Odometer` |
| `get_station` | Command | 5000 ms | 站点信息 |
| `get_mode` / `set_mode` | Command | 3000 ms | `ChassisMode` |
| `get_parking` / `set_parking` | Command | 3000 ms | 驻停 |
| `get_lock` / `set_lock` | Command | 3000 ms | 锁止 |
| `get_pause` / `set_pause` | Command | 3000 ms | 暂停 |
| `get_linear_velocity_limit` / `set_linear_velocity_limit` | Command | 3000 ms | 线速度上限 |
| `get_angular_velocity_limit` / `set_angular_velocity_limit` | Command | 3000 ms | 角速度上限 |
| `get_linear_acceleration_limit` / `set_linear_acceleration_limit` | Command | 3000 ms | 线加速度上限 |
| `get_angular_acceleration_limit` / `set_angular_acceleration_limit` | Command | 3000 ms | 角加速度上限 |
| `servo_twist` | Command | 2000 ms | 速度指令 |
| `stop` | Command | 5000 ms | 平台侧刹停 |
| `move_pose` | Operation | — | 位姿目标（含快捷重载） |
| `move_pose_relative` | Operation | — | 相对位姿 |
| `move_station` | Operation | — | 站点导航 |
| `pose` / `twist` / `stage` | Channel | — | `Pose2d` / `Twist2d` / 阶段 |
| `get_stations` | Command | 1000 ms | 别名 |

Operation 类：`MovePoseOperation`、`MovePoseRelativeOperation`、`MoveStationOperation`。

Channel 类：`PoseChannel`、`TwistChannel`、`StageChannel`。

`move_pose` 与 `move_station` 各有一个便捷重载，直接收参数而不收 request 对象：

```cpp
// 目标位姿 + 导航模式 + 容差 + 等待预算
auto op = robot.chassis().move_pose(target, fabot::chassis::NavigationMode::AUTONOMOUS,
                                    0.05, 0.1, 30.0);
// 站点 id + 导航模式 + 等待预算
auto op2 = robot.chassis().move_station("dock_a");
```

## 相关

- [C++ API 参考总览](./index.md)
