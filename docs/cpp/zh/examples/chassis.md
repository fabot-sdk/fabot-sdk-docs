---
title: 底盘示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 底盘示例

速度伺服、站点与位姿导航、驻停与锁止，入口是 `robot.chassis()`。底盘命令默认超时普遍是 3000 ms，比上肢长。

> 本页与 [Python 示例](../../python/reference/chassis.md) 逐项对应。接口全表见 [底盘示例](../reference/chassis.md)。

## 速度伺服

```cpp
// 前进 0.2 m/s，不转向
robot.chassis().servo_twist(0.2, 0.0, 0.0);
```

## 去一个站点

```cpp
auto op = robot.chassis().move_station("dock_a");
auto snapshot = op.get();

// 到达前可以取消
if (need_abort) {
    snapshot = op.cancel();
}
```

## 按位姿导航

```cpp
fabot::chassis::PoseMove move;
move.target = std::make_unique<fabot::types::Pose2d>();
move.target->x = 1.5;
move.target->y = 0.0;
move.target->theta = 0.0;
move.position_tolerance = 0.05;
move.wait_timeout = 30.0;

auto op = robot.chassis().move_pose(move);
```

## 读状态与驻停

```cpp
const auto pose = robot.chassis().get_pose();
const auto stage = robot.chassis().get_stage();
std::cout << pose.x << ',' << pose.y << " stage="
          << static_cast<int>(stage) << '\n';

robot.chassis().set_parking(true);       // 驻停
robot.chassis().set_parking(false);
```

## 相关

- [底盘 Chassis](../reference/chassis.md)：全部命令与默认超时
- [命令与长时操作](../usage/basics/commands-operations.md)：导航 Operation 的取消
