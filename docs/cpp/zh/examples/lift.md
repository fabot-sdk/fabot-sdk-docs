---
title: 升降柱示例
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 升降柱示例

高度读写、绝对 / 相对运动、回零与伺服，入口是 `robot.lift()`。

> 本页与 [Python 示例](../../python/reference/lift.md) 逐项对应。接口全表见 [升降柱示例](../reference/lift.md)。

## 确认可用后回零

```cpp
if (!robot.lift().health().is_usable) {
    std::cerr << "lift not usable\n";
    return 1;
}

fabot::lift::HomeMove home;
auto op = robot.lift().move_home(home);
op.get();                                  // 等终态
```

升降柱没有独立使能接口。位置命令、`servo_height` 与 `move_home` 会自行完成故障恢复并使能。

## 绝对与相对运动

```cpp
fabot::lift::HeightMove move;
move.target = 0.35;                        // 目标高度，米
move.wait_timeout = 20.0;
auto op = robot.lift().move_height(move);

fabot::lift::HeightMove relative = move;
relative.target = 0.05;                    // 在当前高度基础上 +0.05
auto op2 = robot.lift().move_height_relative(relative);
```

## 速度上限与伺服

```cpp
robot.lift().set_velocity_limit(0.05);
robot.lift().servo_height(0.4);
```

## 订阅高度流

```cpp
auto channel = robot.lift().height();
auto sub = channel.on_frame([](fabot::lift::HeightChannelEvent event) {
    if (auto* frame = std::get_if<fabot::lift::HeightChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## 记住并召回高度点

名字去掉首尾空白，1–64 字节。同名再次保存会覆盖。回零成功或编码器故障会清空已存的点。

```cpp
auto saved = robot.lift().save_height_point("pick");
fabot::lift::HeightPointName recall;
recall.name = "pick";
auto op = robot.lift().move_height_point(recall);
robot.lift().delete_height_point("pick");
```

## 相关

- [升降柱 Lift](../reference/lift.md)
- [故障排除](../troubleshooting.md)：升降柱不动时的排查
