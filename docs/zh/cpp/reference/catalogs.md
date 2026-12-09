---
title: 文本目录（C++ 无对应 API）
status: draft
description: C++ SDK 没有 Catalogs 文本目录 API。本页说明原因、哪些场景需要文案、以及在 C++ 应用里获得可读文本的三条替代路径。
owner: fabot-core
updated: 2026-12-09
---

# 文本目录（C++ 无对应 API）

Python SDK 提供 `Catalogs`，把诊断码、日志键、指标名映射成本地化文本。**C++ SDK 没有这个 API**，这是两套 SDK 的一处刻意不对称。

## 为什么没有

文本目录是一份随 SDK 版本嵌入的快照，Python 侧以数据包形式随 wheel 分发。C++ 发行包只带头文件、一个 `libfabot_sdk.so` 与 CMake 配置，不携带这份文本数据。诊断码本身在两套 SDK 之间完全一致，缺的只是「码 → 人话」的映射表。

## 什么时候会缺文本

| 场景 | C++ 侧现状 |
|------|-----------|
| 同步调用失败 | 抛 `std::runtime_error`，`what()` 只有 message 与 `0x%08X` 形式的码 |
| 异步调用失败 | `Result::error()` 有完整 `code` / `message` / `category`，但仍是原始文本 |
| 槽位故障快照 | 故障袋里有码，没有本地化描述 |
| 日志 / 指标 | 原样透传，不做文本渲染 |

## 三条替代路径

### 1. 用码查公开码表

诊断码的编码结构与域 / 模块划分与 Python 完全相同。开发期直接对照 [Python 诊断码参考](../../python/reference/error-codes.md)，或对照 [Python 文本目录](../../python/reference/catalogs.md) 看它渲染成什么文本。

### 2. 在机器人主机上查

机器人系统自带渲染能力：`fabot doctor`、`fabot logs` 与本地控制台都会把码显示成可读文本。现场排查时这是最快的一条路，见 [机器人系统运维](../../robot-system/operations.md)。

### 3. 在应用侧自建文案表

需要在产品界面上展示可读错误时，按用到的码维护一张表：

```cpp
const char* describe(std::uint32_t code)
{
    switch (code) {
    case 0x010E0001: return "resource busy";
    case 0x010E0002: return "invalid argument";
    // …
    default: return "unknown error";
    }
}
```

两点建议：

- 以 `code` 为键，不要用 `message` 字符串匹配——文本会随版本变；
- 只覆盖你实际会展示给用户的码，其余按 `ErrorCategory` 给通用文案，见 [诊断码参考](./error-codes.md)。

## 相关

- [诊断码参考](./error-codes.md)：码结构与分类
- [错误处理](../usage/diagnostics/errors.md)：错误模型与重试
- [Python 文本目录](../../python/reference/catalogs.md)：作为对照的 Python 侧实现
