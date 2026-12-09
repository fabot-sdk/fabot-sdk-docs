---
title: 更新日志
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 更新日志

按版本倒序列出 C++ SDK 的对外可见变更。C++ 与 Python 同源同版本，版本内容主体相同；本页只列 C++ 侧可见的部分，完整的 SDK 变更见 [Python 更新日志](../python/changelog.md)。

## 1.2.0-dev.16

开发版

### 新增

- C++ SDK 首次建立独立的文档轨道，与 Python 文档逐路径对称。
- 参考区补齐 16 个能力模块页、诊断码、文本目录说明、技能与平台服务页。
- 示例区新增 21 页按能力组织的 C++ 示例。
- 概述、环境要求、连接、命令与长时操作、状态与故障、坐标系、配置、Mock、迁移等概念页提供 C++ 版本。

### 变更

- 运动类 Operation 只收 request 对象（`move_joint(JointMove)` 等），不展开为位置参数。
- 同步层失败抛 `std::runtime_error`，诊断码需经传输层 `Result` 获取。

### 兼容性

- 本版为开发版，不承诺与历史版本的行为兼容。
- 需 C++17 与 CMake ≥ 3.24；发行包按 amd64 / arm64 分别发布。

## 版本配套

C++ SDK 与 Python SDK、机器人系统使用同一套产品版本号。同版本组合是主要验证过的用法；混用版本请自行完整验证。版本号读法与两端核对方式见 [版本配套](../robot-system/compatibility.md)。
