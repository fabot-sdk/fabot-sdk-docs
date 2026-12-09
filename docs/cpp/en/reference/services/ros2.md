---
title: ROS 2 Service (Ros2)
status: draft
description: The C++ Ros2ServiceHandle — service start/stop and config, plus the ROS 2 graph, call, pub/sub and parameter operations inherited from FabotRos2Proxy.
owner: fabot-core
updated: 2026-12-09
---

# ROS 2 Service (Ros2)

`robot.services().ros2()` returns a `Ros2ServiceHandle`: a service handle (start/stop, state, config) that also derives from `fabot::fabot_ros2::FabotRos2Proxy`, and therefore carries the full ROS 2 graph and business surface.

Headers: `<fabot/services.hpp>`, `<fabot/capabilities/fabot_ros2/fabot_ros2_proxy.hpp>`.

## Service handle methods

| Method | Meaning |
|--------|---------|
| `start()` | Launch the process; **does not wait for readiness** |
| `stop()` | Drain hard dependencies, then stop |
| `restart()` | Wait for the old process to exit, then launch |
| `state()` | `fabot::client::ServiceState` |
| `is_running()` | Whether it runs |
| `get_config()` / `set_config(cfg)` | `fabot::services::ros2::Ros2Config` |

## ROS 2 graph methods

| Name | Default timeout | Meaning |
|------|-----------------|---------|
| `list_nodes` | 3000 ms | List nodes |
| `node_info` | 3000 ms | One node's info |
| `list_topics` | 3000 ms | List topics |
| `topic_info` | 3000 ms | One topic's info |
| `list_services` | 3000 ms | List services |
| `service_type` | 3000 ms | Look up a service type |
| `list_actions` | 3000 ms | List actions |
| `call_service` | 10000 ms | Call a service |
| `publish` | 3000 ms | Publish one message |
| `subscribe` | 3000 ms | Subscribe to a topic |
| `unsubscribe` | 3000 ms | Unsubscribe |
| `list_parameters` | 3000 ms | List parameters |
| `get_parameter` | 3000 ms | Read a parameter |
| `set_parameter` | 10000 ms | Write a parameter |
| `send_goal` | — | Send an action goal, returns an Operation |
| `messages` | — | Topic message stream (Channel) |

## Usage

```cpp
auto& ros2 = robot.services().ros2();
if (!ros2.is_running()) {
    ros2.start();          // the process may not be ready when this returns
}

const auto nodes = ros2.list_nodes();
for (const auto& node : nodes.nodes) {
    std::cout << node.name << '\n';
}
```

:::warning Poll state after start
A successful `start()` only means the desired state changed and the process was launched. Wait until `state()` reports Ready before calling business methods, or you will get not-ready errors.
:::

## See also

- [Skills, Services and Typed Configuration](./index.md): the shared service-handle shape
- [Platform Services](../../usage/configuration/services.md): service lifecycle semantics
- [ROS 2 Service (Python)](../../../python/reference/services/ros2.md): the same capability in the Python reference
