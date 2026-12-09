---
title: 文本目录
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 文本目录

C++ 没有 `Catalogs` API。本页说明缺什么、什么时候会缺文本、以及三条替代路径。

> 本页与 [Python 文档同名页](../../../python/usage/diagnostics/catalogs.md) 逐路径对应，内容是 C++ SDK 的写法。

## 结论先说

Python 的 `Catalogs` 把诊断码、日志键、指标名映射成本地化文本。**C++ 没有这个 API**：发行包只带头文件、一个 `libfabot_sdk.so` 与 CMake 配置，不带文本数据快照。

## 什么时候会缺文本

| 场景 | C++ 侧表现 |
|------|-----------|
| 同步调用失败 | `std::runtime_error` 的 `what()` 只有 message 与 `0x%08X` 码 |
| 异步调用失败 | `Result::error()` 有完整码与文本，但仍是原始消息 |
| 故障袋 | 有码，无本地化描述 |
| 日志 / 指标 | 原样透传 |

## 三条替代路径

1. **查公开码表**：诊断码结构与域 / 模块划分与 Python 相同，开发期对照 [诊断码参考](../../reference/error-codes.md) 与 [Python 文本目录](../../../python/reference/catalogs.md)。
2. **在机器人主机上查**：`fabot doctor`、`fabot logs` 与本地控制台都会渲染文本，见 [机器人系统运维](../../../robot-system/operations.md)。
3. **应用侧自建表**：按用到的码维护一张 `switch`，以 `code` 为键而不要匹配 `message`。

```cpp
const char* describe(std::uint32_t code)
{
    switch (code) {
    case 0x010E0001: return "resource busy";
    case 0x010E0002: return "invalid argument";
    default: return "unknown error";
    }
}
```

## 相关

- [诊断码参考](../../reference/error-codes.md)
- [错误处理](./errors.md)
- [Python 文本目录](../../../python/reference/catalogs.md)：作为对照

## 相关


