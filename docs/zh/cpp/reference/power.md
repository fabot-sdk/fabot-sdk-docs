---
title: 电源 Power
status: draft
description: C++ 电源接口：只有状态与配置入口，电量数据经 robot.status() 读取。
owner: fabot-core
updated: 2026-12-09
---

# 电源 Power

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/power.md) 结构对应。

电源**没有**属性读写方法、没有 Operation、也没有通道。它的公开面只有公共骨架：

| 名字 | 类型 | 说明 |
|------|------|------|
| `get_slot_status` | Command | 状态袋 `StatusBag` |
| `health` | Command | `SlotHealth` |
| `get_lifecycle` | Command | `CapabilityLifecycleSnapshot` |
| `get_faults` | Command | 电源故障袋 |
| `self_check` | Command | 槽位自检 |
| `get_config` / `set_config` | Command | 配置域 |
| `ping` | Command | 往返时延，默认 1000 ms |

要读电量、电压、电流、温度与充电状态，用整机聚合：

```cpp
const auto status = robot.status();
const auto& p1 = status.power_1;
std::cout << p1.energy << " % " << p1.voltage << " V "
          << p1.current << " A " << p1.temperature << " C\n"
          << (p1.is_charging ? "charging" : "discharging") << '\n';
```

`fabot::power::Status` 的字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| `energy` | `int32` | 电量百分比 |
| `voltage` | `double` | 电压 |
| `current` | `double` | 电流 |
| `temperature` | `int32` | 温度 |
| `is_charging` | `bool` | 是否充电中 |

双电源机型用 `power_1` 与 `power_2` 两路；单电源机型 `power_2` 的状态为空壳。

:::note 为什么 Power 这么薄
电源能力在契约里只声明了状态字段，没有可调参数。状态随 `robot.status()` 一起下发，比单独发一次实时查询更省往返。要在电量变化时收到通知，订阅整机故障或轮询 `status()`。
:::

## 相关

- [C++ API 参考总览](./index.md)
