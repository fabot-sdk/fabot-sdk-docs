---
title: Configuration Management
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Configuration Management

Two config layers: the untyped YAML entry and the strongly typed `RobotConfig`.

> This page pairs path-for-path with the [Python page](../../../python/usage/configuration/configuration.md); the content here covers the C++ SDK.

## Two entries

| Entry | Form | Use |
|-------|------|-----|
| `robot.configuration()` | YAML text in and out | Whole-document apply, CAS |
| `robot.typed_configuration()` | `RobotConfig` / `SlotBinding` | Read-modify-write, submit only touched rows |

## The untyped entry

```cpp
const auto state = robot.configuration().get_config();
std::cout << state.revision << '\n';

const auto next = robot.configuration().apply_config(state.revision, yaml_text);
```

`revision` is the expected CAS version; a mismatch fails, so re-read and retry.

## The typed entry

```cpp
auto config = robot.typed_configuration().get();

config.left_arm().bind("fabot_arm", "{}", /*required=*/true, /*enabled=*/true, std::nullopt);
const auto applied = robot.typed_configuration().apply(config);
```

Only rows touched by `bind` / `unbind` are rewritten; the server preserves the rest.

## The three enable tables

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("frame_align", false);
config.set_service_enabled("obs_collector", true);
config.set_strategy_enabled("recovery_strategy", true);
robot.typed_configuration().apply(config);
```

`false` is always written; `true` only when the row already had `enabled`. Unknown ids are rejected rather than added.

## Backup and migration

```cpp
const auto yaml = robot.typed_configuration().get().to_yaml();
auto restored = fabot::RobotConfig::parse_yaml(yaml);
```

Unknown fields survive through `to_yaml`, which makes this suitable for backup-and-restore.

## Timeouts

`apply_config` waits up to 10 seconds by default (`config_apply_timeout`), since it may have to wait out a slot move. Directory reads still use `resolve_timeout` (1 second).

## See also

- [Skills, Services and Typed Configuration](../../reference/services/index.md): the full interface
- [Configuration example](../../examples/configuration.md): runnable snippets
- [Platform Services](./services.md)

## See also


