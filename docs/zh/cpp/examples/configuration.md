---
title: 配置示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 配置示例

读改写槽位绑定，以及技能 / 服务开关。入口是 `robot.typed_configuration()`。

> 本页与 [Python 示例](../../python/examples/configuration.md) 逐项对应。接口全表见 [配置示例](./configuration.md)。

## 绑定一个槽位

```cpp
auto config = robot.typed_configuration().get();

config.head().bind(
    "fabot_voice",
    R"({"node":{"node_name":"fabot_ros2"}})",
    /*required=*/true,
    /*enabled=*/true,
    std::nullopt);

// 只提交被碰过的行
const auto applied = robot.typed_configuration().apply(config);
```

## 解除绑定

```cpp
auto config = robot.typed_configuration().get();
config.left_gripper().unbind();
robot.typed_configuration().apply(config);
```

## 改技能与服务开关

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("camera_sync", false);
config.set_service_enabled("obs_collector", true);
robot.typed_configuration().apply(config);
```

开关只改**已有行**：`false` 总会写入，`true` 只在该行本来就有 `enabled` 时写入。未知 id 会拒绝。

## 导出与备份

```cpp
const auto yaml = robot.typed_configuration().get().to_yaml();
// 保存 yaml；之后可用 RobotConfig::parse_yaml 读回
auto restored = fabot::RobotConfig::parse_yaml(yaml);
```

## 无类型入口

```cpp
const auto state = robot.configuration().get_config();
const auto next = robot.configuration().apply_config(state.revision, yaml_text);
```

无类型入口直接收发 YAML 文本，CAS 靠 `revision`。

## 相关

- [技能、服务与类型化配置](../index.md)
- [配置管理](./configuration.md)：配置模型
