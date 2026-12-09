---
title: IO (GPIO lines and chips)
status: draft
description: C++ IO interface: GPIO line acquire, release, level read/write and chip enumeration.
owner: fabot-core
updated: 2026-12-09
---

# IO (GPIO lines and chips)

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/io.md) of the same name.

GPIO line acquire, release, level read/write and chip enumeration. No Operations, no channels.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `chips` | Command | 1000 ms | Enumerate chips and lines, `Chips` |
| `acquire` | Command | 1000 ms | Claim a line, returns `LineApplied` |
| `release` | Command | 1000 ms | Release a line |
| `set_level` | Command | 1000 ms | Set the level, returns `LineLevelApplied` |
| `get_level` | Command | 1000 ms | Read the level |

### Enumerate before claiming

Line numbers and directions depend on the chip, so never hard-code them:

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

`Chips` holds `outcome` and `chips` (`std::vector<std::unique_ptr<Chip>>`); a `Chip` has `name` / `label` / `lines`; each `ChipLine` has `line` / `name` / `consumer`.

### Claim and read/write

```cpp
// Claim: chip name + line number + direction + initial level
auto applied = robot.io().acquire("gpiochip0", 17, fabot::io::PinDirection::OUTPUT, false);
if (!applied.outcome || !applied.outcome->success) {
    std::cerr << "acquire failed\n";
}

robot.io().set_level("gpiochip0", 17, true);
const auto level = robot.io().get_level("gpiochip0", 17);

robot.io().release("gpiochip0", 17);      // release when done; do not keep the line held
```

`PinDirection` decides whether the line is an input or an output; calling `set_level` on an input line is rejected.

:::warning Lines are exclusive resources
Once a line is claimed, no other caller can claim it. A process exiting abnormally does not release it — when inspecting a site, use `chips` to see whether a line is still claimed, and have the holder release it if needed.
:::

## See also

- [C++ API Reference Overview](./index.md)
