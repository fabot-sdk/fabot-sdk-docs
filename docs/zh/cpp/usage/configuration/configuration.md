---
title: 配置管理
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 配置管理

两层配置：无类型的 YAML 入口与强类型的 `RobotConfig`。

> 本页与 [Python 文档同名页](../../../python/usage/configuration/configuration.md) 逐路径对应，内容是 C++ SDK 的写法。

## 两个入口

| 入口 | 形态 | 用法 |
|------|------|------|
| `robot.configuration()` | YAML 文本进出 | 整体替换、CAS |
| `robot.typed_configuration()` | `RobotConfig` / `SlotBinding` | 读改写、只提交碰过的行 |

## 无类型入口

```cpp
const auto state = robot.configuration().get_config();
std::cout << state.revision << '\n';

const auto next = robot.configuration().apply_config(state.revision, yaml_text);
```

`revision` 是 CAS 的期望版本；不匹配就失败，重新读再试。

## 类型化入口

```cpp
auto config = robot.typed_configuration().get();

config.left_arm().bind("fabot_arm", "{}", /*required=*/true, /*enabled=*/true, std::nullopt);
const auto applied = robot.typed_configuration().apply(config);
```

只有被 `bind` / `unbind` 碰过的行会被改写，其余由服务端保留。

## 三个开关表

```cpp
auto config = robot.typed_configuration().get();
config.set_skill_enabled("camera_sync", false);
config.set_service_enabled("obs_collector", true);
config.set_strategy_enabled("recovery_strategy", true);
robot.typed_configuration().apply(config);
```

`false` 总会写入，`true` 只在该行本来就有 `enabled` 时写入；未知 id 拒绝，不新增行。

## 备份与迁移

```cpp
const auto yaml = robot.typed_configuration().get().to_yaml();
auto restored = fabot::RobotConfig::parse_yaml(yaml);
```

未知字段经 `to_yaml` 保留，适合备份后原样恢复。

## 超时

`apply_config` 默认等 10 秒（`config_apply_timeout`），因为可能要等槽位迁移。目录读取仍用 `resolve_timeout`（1 秒）。

## 相关

- [技能、服务与类型化配置](../../reference/services/index.md)：完整接口
- [配置示例](../../examples/configuration.md)：可运行片段
- [平台服务管理](./services.md)

## 相关


