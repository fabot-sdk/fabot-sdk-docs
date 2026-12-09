---
title: 电源示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 电源示例

电源能力没有属性命令，数据经 `robot.status()` 读整机聚合；入口 `robot.power_1()` / `robot.power_2()` 只提供状态袋与配置。

> 本页与 [Python 示例](../../python/reference/power.md) 逐项对应。接口全表见 [电源示例](../reference/power.md)。

## 读电量与充电状态

```cpp
const auto status = robot.status();

const auto& p1 = status.power_1;
std::cout << p1.energy << " %  " << p1.voltage << " V  "
          << p1.current << " A  " << p1.temperature << " C\n"
          << (p1.is_charging ? "charging" : "discharging") << '\n';
```

## 双电源机型

```cpp
const auto& p2 = status.power_2;
if (p2.energy != 0 || p2.is_charging) {
    std::cout << "power_2 " << p2.energy << " %\n";
}
```

## 低电量监控

```cpp
if (robot.status().power_1.energy < 20) {
    robot.logs().warn("battery below 20%");
}
```

## 故障与生命周期

```cpp
const auto health = robot.power_1().health();
if (!health.is_usable) {
    const auto faults = robot.power_1().get_faults();
    // 按码查诊断码参考
}
```

## 相关

- [电源 Power](../reference/io.md)
- [IO 与电源](../index.md)：IO 与电源的入口形态
