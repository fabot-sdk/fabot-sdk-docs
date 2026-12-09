---
title: IO 示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# IO 示例

GPIO 线占用、读写与释放，入口是 `robot.io()`。芯片名与线号因机型而异，先枚举。

> 本页与 [Python 示例](../../python/reference/io.md) 逐项对应。接口全表见 [IO 示例](../reference/io.md)。

## 枚举芯片与线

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

## 占用、写、读、释放

```cpp
auto applied = robot.io().acquire("gpiochip0", 17,
                                  fabot::io::PinDirection::OUTPUT, false);
if (!applied.outcome || !applied.outcome->success) {
    std::cerr << "acquire failed\n";
}

robot.io().set_level("gpiochip0", 17, true);
const bool level = robot.io().get_level("gpiochip0", 17);

robot.io().release("gpiochip0", 17);
```

:::warning 线是独占资源
一条线被占用后其它调用方无法占用，进程异常退出也不会自动释放。排查现场时先用 `chips` 看线是否还被占着。
:::

## 相关

- [IO（GPIO 线与芯片）](../reference/io.md)
- [IO 与电源](../index.md)
