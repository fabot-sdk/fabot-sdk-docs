---
title: IO（GPIO 线与芯片）
status: draft
description: C++ IO 接口：GPIO 线占用、释放、电平读写与芯片枚举。
owner: fabot-core
updated: 2026-12-09
---

# IO（GPIO 线与芯片）

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/io.md) 结构对应。

GPIO 线的占用、释放、电平读写与芯片枚举。没有 Operation，也没有通道。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `chips` | Command | 1000 ms | 枚举可用芯片与线，`Chips` |
| `acquire` | Command | 1000 ms | 占用一条线，返回 `LineApplied` |
| `release` | Command | 1000 ms | 释放一条线 |
| `set_level` | Command | 1000 ms | 设置电平，返回 `LineLevelApplied` |
| `get_level` | Command | 1000 ms | 读电平 |

### 先枚举再占用

线的编号与方向是芯片相关的，不要写死：

```cpp
const auto chips = robot.io().chips();
if (chips.outcome && !chips.outcome->success) {
    std::cerr << chips.outcome->status_message << '\n';
}
for (const auto& chip : chips.chips) {
    std::cout << chip->name << " lines=" << chip->lines.size() << '\n';
    for (const auto& line : chip->lines) {
        std::cout << "  " << line->line << ' ' << line->name
                  << " consumer=" << line->consumer << '\n';
    }
}
```

`Chips` 带 `outcome` 与 `chips`（`std::vector<std::unique_ptr<Chip>>`）；`Chip` 有 `name` / `label` / `lines`；每条 `ChipLine` 有 `line` / `name` / `consumer`。

### 占用与读写

```cpp
// 占用：芯片名 + 线号 + 方向 + 初始电平
auto applied = robot.io().acquire("gpiochip0", 17, fabot::io::PinDirection::OUTPUT, false);
if (!applied.outcome || !applied.outcome->success) {
    std::cerr << "acquire failed\n";
}

robot.io().set_level("gpiochip0", 17, true);
const auto level = robot.io().get_level("gpiochip0", 17);

robot.io().release("gpiochip0", 17);      // 用完释放，别让线一直占着
```

`PinDirection` 决定这条线是输入还是输出；对输入线调用 `set_level` 会被拒绝。

:::warning 线是独占资源
一条线被占用后其它调用方无法再占用。进程异常退出不会自动释放——检查现场时先用 `chips` 看线是否还处于已占状态，必要时由持有方释放。
:::

## 相关

- [C++ API 参考总览](./index.md)
