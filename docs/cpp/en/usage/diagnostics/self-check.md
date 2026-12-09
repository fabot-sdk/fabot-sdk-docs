---
title: Self-check
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Self-check

Slot-level and robot-level self-check: run IBIT and read the report.

> This page pairs path-for-path with the [Python page](../../../python/usage/diagnostics/self-check.md); the content here covers the C++ SDK.

## How it differs from health

`health()` is a read-only snapshot; `self_check()` **actually runs** the power-on self-test hook and writes the fault latch. The former is cheap, the latter has side effects.

## Slot self-check

```cpp
const auto report = robot.left_arm().self_check();
if (report.overall != fabot::client::SelfCheckVerdict::Pass) {
    for (const auto& item : report.items) {
        std::cout << "0x" << std::hex << item.code
                  << " verdict=" << static_cast<int>(item.verdict) << '\n';
    }
}
```

Omitting the timeout uses the server's default hook budget (about 5 s) while the client waits 10 s. When an e-stop or the lifecycle forbids self-check, the server returns a report with `overall = Fail`, and the SDK passes it through unchanged.

## Robot self-check

```cpp
const auto report = robot.self_check();
std::cout << "overall=" << static_cast<int>(report.overall)
          << " slots=" << report.slots.size() << '\n';
```

Runs one self-check per enabled, adapter-bound slot in spec order. A failing slot does not stop the rest, so the robot-wide `overall` becomes `Fail`; with no slot run at all it is `Skip`. Skills and services do not participate.

## Enums

| Enum | Values |
|------|--------|
| `SelfCheckVerdict` | `Unknown` / `Pass` / `Fail` / `Skip` |
| `SelfCheckType` | `Unknown` / `Pbit` / `Cbit` / `Ibit` |

## See also

- [Status, Faults and Lifecycle](../data/status-faults.md)
- [Core Types and Enums](../../reference/types.md): self-check struct fields
- [Error Handling](./errors.md)

## See also


