---
title: ROS 2 服务 Ros2
status: draft
description: C++ Ros2ServiceHandle：服务启停与配置，外加继承自 FabotRos2Proxy 的 ROS 2 图访问、调用、发布订阅与参数操作。
owner: fabot-core
updated: 2026-12-09
---

# ROS 2 服务 Ros2

`robot.services().ros2()` 返回 `Ros2ServiceHandle`，它既是一个服务句柄（启停、状态、配置），又继承 `fabot::fabot_ros2::FabotRos2Proxy`，因此带一整套 ROS 2 图访问与业务操作。

头文件：`<fabot/services.hpp>`、`<fabot/capabilities/fabot_ros2/fabot_ros2_proxy.hpp>`。

## 服务句柄方法

| 方法 | 说明 |
|------|------|
| `start()` | 拉起进程，**不等待就绪** |
| `stop()` | 先排空硬依赖再停进程 |
| `restart()` | 等旧进程退出后拉起 |
| `state()` | `fabot::client::ServiceState` |
| `is_running()` | 是否在运行 |
| `get_config()` / `set_config(cfg)` | `fabot::services::ros2::Ros2Config` |

## ROS 2 图访问方法

| 名字 | 默认超时 | 说明 |
|------|----------|------|
| `list_nodes` | 3000 ms | 列出节点 |
| `node_info` | 3000 ms | 单节点信息 |
| `list_topics` | 3000 ms | 列出话题 |
| `topic_info` | 3000 ms | 单话题信息 |
| `list_services` | 3000 ms | 列出服务 |
| `service_type` | 3000 ms | 查服务类型 |
| `list_actions` | 3000 ms | 列出动作 |
| `call_service` | 10000 ms | 调用服务 |
| `publish` | 3000 ms | 发布一条消息 |
| `subscribe` | 3000 ms | 订阅话题 |
| `unsubscribe` | 3000 ms | 取消订阅 |
| `list_parameters` | 3000 ms | 列出参数 |
| `get_parameter` | 3000 ms | 读参数 |
| `set_parameter` | 10000 ms | 写参数 |
| `send_goal` | — | 发送动作目标，返回 Operation |
| `messages` | — | 话题消息流（Channel） |

## 用法

```cpp
auto& ros2 = robot.services().ros2();
if (!ros2.is_running()) {
    ros2.start();          // 返回时进程可能还没就绪
}

const auto nodes = ros2.list_nodes();
for (const auto& node : nodes.nodes) {
    std::cout << node.name << '\n';
}
```

:::warning start 之后要轮询 state
`start()` 成功只代表期望状态已改、进程已拉起。等到 `state()` 报 Ready 再调业务方法，否则会拿到未就绪错误。
:::

## 相关

- [技能、服务与类型化配置](./index.md)：服务句柄的统一形态
- [平台服务管理](../../usage/configuration/services.md)：服务生命周期语义
- [ROS 2 服务（Python）](../../../python/reference/services/ros2.md)：同一能力的 Python 参考
