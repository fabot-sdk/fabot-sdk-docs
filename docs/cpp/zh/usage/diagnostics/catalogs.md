---
title: 文本目录
status: draft
owner: fabot-core
updated: 2026-12-30
---

# 文本目录

C++ 有 `fabot::Catalogs`。`Catalogs::load()` 绑定编译进 SDK 的文本表。失败原因和建议在 `diagnostics.description` / `advice` 上；短句用 `format_error` 等，整段报告用 `format_diagnostic`。接口见 [文本目录 Catalogs](../../reference/catalogs.md)。

> 本页与 [Python 文档同名页](../../../python/usage/diagnostics/catalogs.md) 逐路径对应，内容是 C++ SDK 的写法。

## 结论先说

```cpp
auto catalogs = fabot::Catalogs::load("zh-CN");
const auto reason = catalogs.format_error(error);
const auto report = fabot::format_diagnostic(error, "zh-CN");
```

空语言用进程默认（`FABOT_LANG`，否则 `en`）。自由函数 `fabot::format_error` 走 `Catalogs::default_catalogs()`。

## 各处的文本从哪来

| 场景 | C++ 侧 |
|------|--------|
| 同步调用失败 | 抛 `fabot::client::SdkError`，`what()` 已是整段报告 |
| 异步调用失败 | `Result::error().diagnostics` 带 `description` / `advice` |
| 诊断码短句 | `format_error` / `format_fault` |
| 日志 / 指标 / 事件 | `format_log` / `format_metric` / `format_event` |

## 三条替代路径

1. **查公开码表**：诊断码结构与域 / 模块划分与 Python 相同，开发期对照 [诊断码参考](../../reference/error-codes.md) 与 [Python 文本目录](../../../python/reference/catalogs.md)。
2. **在机器人主机上查**：`fabot doctor`、`fabot obs logs` 与本地控制台都会渲染文本，见 [机器人系统运维](../../../robot-system/operations.md)。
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


