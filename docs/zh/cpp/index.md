---
title: C++ SDK 文档
status: draft
owner: fabot-core
updated: 2026-12-09
---

# C++ SDK 文档

C++ SDK 以 `fabot-sdk-cpp_<版本>_<架构>.zip` 分发，集成方式是 `find_package(fabot_sdk)` 加 `fabot_sdk::fabot_sdk`。本区文档与 [Python SDK 文档](../python/index.md) 逐路径对应，顶栏「语言」下拉可在两者间切换。

## 从这里开始

| 页面 | 内容 |
|------|------|
| [概述与架构](./getting-started/overview.md) | SDK 在系统中的位置、能力 / 槽位 / Proxy、两层 API |
| [环境要求](./getting-started/requirements.md) | 操作系统、架构、编译器与网络条件 |
| [安装 C++ SDK](./getting-started/install.md) | 解压归档、运行安装脚本、CMake 集成、卸载 |
| [第一个 C++ 程序](./getting-started/quickstart.md) | CMake 工程、Mock 冒烟、连接并调用能力 |

## 章节

| 页面 | 内容 |
|------|------|
| [常规操作](./usage/index.md) | 连接、命令与长时操作、事件与通道、状态与故障、配置、Mock、从 Python 迁移 |
| [示例](./examples/index.md) | 按能力分页的完整 C++ 示例 |
| [API 参考](./reference/index.md) | `fabot::Robot` 门面、核心类型、16 个能力模块、技能与平台服务 |
| [故障排除](./troubleshooting.md) | 连不上、`wait_ready`、Operation 失败、急停恢复等 |
| [更新日志](./changelog.md) | 各版本 C++ SDK 的对外可见变化 |

## 与 Python SDK 的关系

两套 SDK 同源同版本，接口面大体一致。C++ 特有的取舍（`Result` / `Future`、运动接口只收 request 对象、坐标系接口缺口、Mock 通道需注入）写在 [从 Python 迁移](./usage/testing/migration.md)。

机器人主机上那套软件的安装与配置不属于任一 SDK，见 [机器人系统](../robot-system/install.md)。
