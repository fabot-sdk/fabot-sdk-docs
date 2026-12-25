---
title: 文本目录 Catalogs
status: draft
description: C++ 文本目录 fabot::Catalogs：load 绑定编译进 SDK 的文本表，format_error / format_fault / format_log / format_metric / format_event 把码和键渲染成短句。整段错误报告用 format_diagnostic。
owner: fabot-core
updated: 2026-12-17
---

# 文本目录 Catalogs

C++ 有 `fabot::Catalogs`。`Catalogs::load()` 绑定编译进 SDK 的文本表。失败原因和建议已经在错误对象的 `diagnostics.description` / `advice` 上；目录用来把诊断码、日志键、指标名和事件名渲染成短句。整段错误报告用 `fabot::format_diagnostic`，见 [错误处理](../usage/diagnostics/errors.md)。

## 加载

```cpp
auto catalogs = fabot::Catalogs::load("zh-CN");
catalogs.set_language("en");

auto& shared = fabot::Catalogs::default_catalogs();
fabot::set_language("zh-CN");  // 同时改进程默认语言和 default_catalogs()
```

空语言用进程默认（`FABOT_LANG`，未设置则 `en`）。`zh` 会落到 `zh-CN`，再回退到 `en`。

## 查找

| 方法 | 未命中时 |
|------|----------|
| `format_error(code, fallback, locale)` | 回退串非空时用回退串，否则 `0x` 加 8 位十六进制 |
| `format_error(error, locale)` | 回退到 `diagnostics.detail`，不是 `message` |
| `format_fault(code 或带 code 的记录)` | 记录上有 `message` 时把它当作回退 |
| `format_log` / `format_metric` / `format_event` | 返回键或名字 |

`fabot::format_error` 等自由函数等价于 `Catalogs::default_catalogs()` 上的同名方法。

`format_error` 只给原因短句，不含 `advice`。打印整段（原因、上下文、最后一行建议）用 `fabot::format_diagnostic(error, locale)`。同步失败抛出的 `SdkError::what()` 已经是这份报告。

## 相关

- [诊断码参考](./error-codes.md)：码结构与分类
- [错误处理](../usage/diagnostics/errors.md)：`description`、`advice` 与 `format_diagnostic`
- [Python 文本目录](../../python/reference/catalogs.md)：同一套表的 Python 入口
