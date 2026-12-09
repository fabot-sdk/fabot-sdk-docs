---
title: ROS 2 Environment (Ros2Environment)
status: draft
description: The C++ Ros2EnvironmentHandle — read and write the ROS 2 runtime environment config (the communication domain) without controlling any process.
owner: fabot-core
updated: 2026-12-09
---

# ROS 2 Environment (Ros2Environment)

`robot.environments().ros2()` returns a `Ros2EnvironmentHandle`. Unlike `robot.services().ros2()`, it **only handles configuration and never controls a process**.

Header: `<fabot/environments.hpp>`.

## Method index

| Method | Meaning |
|--------|---------|
| `get_config()` | Read `fabot::environments::ros2::Ros2EnvironmentConfig` |
| `set_config(cfg)` | Write the config back; affects the next ROS 2 process launch |

## Config domain

`Ros2EnvironmentConfig` declares a single domain, `communication` (`CommunicationConfig`). Take field shapes from the generated `<fabot/environments/ros2.hpp>`.

```cpp
auto& env = robot.environments().ros2();
auto cfg = env.get_config();
// modify the communication domain, then write back
env.set_config(cfg);
```

:::note Writing config does not apply it
`set_config` only stores the configuration. A running ROS 2 process does not hot-reload it; restart the corresponding service to pick it up — see [Platform Services](../../usage/configuration/services.md).
:::

## Division of labour with the ros2 service

| Entry | Handles |
|-------|---------|
| `robot.environments().ros2()` | Runtime environment config (the `communication` domain) |
| `robot.services().ros2()` | Process start/stop, state, service config (the `node` domain) and graph access |

## See also

- [Skills, Services and Typed Configuration](./index.md)
- [ROS 2 Service (Ros2)](./ros2.md)
- [Ros2Environment (Python)](../../../python/reference/services/ros2_environment.md): the same configuration in the Python reference
