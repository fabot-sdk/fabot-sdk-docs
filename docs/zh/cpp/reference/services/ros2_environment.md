---
title: 运行环境配置 Ros2Environment
status: draft
description: C++ Ros2EnvironmentHandle：只读写 ROS 2 运行环境配置（communication 域），不控制进程。
owner: fabot-core
updated: 2026-12-09
---

# 运行环境配置 Ros2Environment

`robot.environments().ros2()` 返回 `Ros2EnvironmentHandle`。与 `robot.services().ros2()` 不同，它**只管配置，不控制进程**。

头文件：`<fabot/environments.hpp>`。

## 方法索引

| 方法 | 说明 |
|------|------|
| `get_config()` | 读 `fabot::environments::ros2::Ros2EnvironmentConfig` |
| `set_config(cfg)` | 写回配置，影响下次启动的 ROS 2 进程 |

## 配置域

`Ros2EnvironmentConfig` 只声明一个配置域 `communication`（`CommunicationConfig`）。字段形状以生成头 `<fabot/environments/ros2.hpp>` 为准。

```cpp
auto& env = robot.environments().ros2();
auto cfg = env.get_config();
// 修改 communication 域后写回
env.set_config(cfg);
```

:::note 改配置不等于生效
`set_config` 只落配置。已经跑着的 ROS 2 进程不会热加载，需要重启对应服务才会用新配置，见 [平台服务管理](../../usage/configuration/services.md)。
:::

## 与 ros2 服务的分工

| 入口 | 管什么 |
|------|--------|
| `robot.environments().ros2()` | 运行环境配置（`communication` 域） |
| `robot.services().ros2()` | 进程启停、状态、服务配置（`node` 域）与图访问 |

## 相关

- [技能、服务与类型化配置](./index.md)
- [ROS 2 服务 Ros2](./ros2.md)
- [运行环境配置（Python）](../../../python/reference/services/ros2_environment.md)：同一配置的 Python 参考
