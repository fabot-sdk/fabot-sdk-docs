---
title: IO Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# IO Example

GPIO line acquire, read/write and release through `robot.io()`. Chip names and line numbers vary by model, so enumerate first.

> This page pairs with the [Python example](../../python/reference/io.md). The full API table is in [IO Example](../reference/io.md).

## Enumerate chips and lines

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

## Acquire, write, read, release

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

:::warning Lines are exclusive resources
Once a line is claimed, no other caller can claim it, and an abnormally exiting process does not release it. When inspecting a site, use `chips` to see whether a line is still held.
:::

## See also

- [IO (GPIO lines and chips)](../reference/io.md)
- [IO and Power](../index.md)
