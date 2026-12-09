---
title: Configuration Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Configuration Example

Read-modify-write slot bindings plus skill and service switches through `robot.typed_configuration()`.

> This page pairs with the [Python example](../../python/examples/configuration.md). The full API table is in [Configuration Example](./configuration.md).

## Bind one slot

```cpp
auto config = robot.typed_configuration().get();

config.head().bind(
    "fabot_voice",
    R"({"node":{"node_name":"fabot_ros2"}})",
    /*required=*/true,
    /*enabled=*/true,
    std::nullopt);

// Only touched rows are submitted
const auto applied = robot.typed_configuration().apply(config);
```

## Unbind

```cpp
auto config = robot.typed_configuration().get();
config.left_gripper().unbind();
robot.typed_configuration().apply(config);
```

## Toggle skills and services

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("camera_sync", false);
config.set_service_enabled("obs_collector", true);
robot.typed_configuration().apply(config);
```

The toggles only touch **existing** rows: `false` is always written, while `true` is written only when the row already had `enabled`. Unknown ids are rejected.

## Export and back up

```cpp
const auto yaml = robot.typed_configuration().get().to_yaml();
// save the yaml; read it back later with RobotConfig::parse_yaml
auto restored = fabot::RobotConfig::parse_yaml(yaml);
```

## The untyped entry

```cpp
const auto state = robot.configuration().get_config();
const auto next = robot.configuration().apply_config(state.revision, yaml_text);
```

The untyped entry exchanges YAML text directly, with CAS driven by `revision`.

## See also

- [Skills, Services and Typed Configuration](../index.md)
- [Configuration Management](./configuration.md): the config model
