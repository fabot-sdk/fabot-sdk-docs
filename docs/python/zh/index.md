---
title: Python SDK 文档
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Python SDK 文档

Python SDK 以 `fabot-sdk` wheel 分发，导入名 `fabot`。本区文档与 [C++ SDK 文档](../cpp/index.md) 逐路径对应，顶栏「语言」下拉可在两者间切换。

## 从这里开始

| 页面 | 内容 |
|------|------|
| [概述与架构](./getting-started/overview.md) | SDK 在系统中的位置、能力 / 槽位 / Proxy、两层 API |
| [环境要求](./getting-started/requirements.md) | 操作系统、架构、Python 版本与网络条件 |
| [安装 Python SDK](./getting-started/install.md) | wheel 安装、依赖说明与安装校验 |
| [第一个程序](./getting-started/quickstart.md) | 三段式上手：连通、探测槽位、调用能力 |

## 章节

| 页面 | 内容 |
|------|------|
| [常规操作](./usage/index.md) | 连接、命令与长时操作、事件与通道、状态与故障、配置、Mock、版本迁移 |
| [示例](./examples/index.md) | 按能力分页的完整 Python 示例 |
| [API 参考](./reference/index.md) | Robot 入口、诊断码、文本目录、15 个能力模块、技能与平台服务 |
| [故障排除](./troubleshooting.md) | 连不上、`wait_ready`、Operation 失败、急停恢复等 |
| [更新日志](./changelog.md) | 各版本 SDK 的对外可见变化 |

## 与 C++ SDK 的关系

两套 SDK 同源同版本。C++ 侧与 Python 的差异（`Result` / `Future`、运动接口形态、坐标系接口缺口、Mock 通道）见 [C++ 文档 · 从 Python 迁移](../cpp/usage/testing/migration.md)。

机器人主机上那套软件的安装与配置不属于任一 SDK，见 [机器人系统](../robot-system/install.md)。
