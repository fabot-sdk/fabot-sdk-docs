---
title: 错误处理
status: draft
owner: fabot-core
updated: 2026-12-17
---

# 错误处理

C++ 的错误模型：`FabotError`、`ErrorCategory`、同步与异步两层的差异，以及重试策略。

> 本页与 [Python 文档同名页](../../../python/usage/diagnostics/errors.md) 逐路径对应，内容是 C++ SDK 的写法。

## 两层的错误形态

| 层 | 失败表现 |
|----|----------|
| 产品层（Proxy 同步方法） | 抛 `fabot::client::SdkError`（`std::runtime_error` 子类）。`what()` 是完整渲染，`code` / `category` / `diagnostics` 都在 |
| 传输层（`SystemClient` / `SlotHandle`） | 返回 `Result<T>`，`error()` 为带 `code` / `category` / `diagnostics` 的 `FabotError` |

## FabotError

| 字段 | 说明 |
|------|------|
| `code` | 32 位诊断码 |
| `message` | 按进程语言渲染的完整报告（见下文）。构造时传入的本地说明在 `diagnostics.detail` |
| `category` | 本地分类，不随协议传递 |
| `diagnostics.description` | 失败原因。服务端拒绝或诊断码命中目录时，按当前语言写入 |
| `diagnostics.advice` | 排查建议。写入条件与语言同上 |
| `diagnostics.trace_id` | 链路追踪 id，用于与机器人端日志对照 |

`ErrorCategory` 十个取值见 [命令与长时操作](../basics/commands-operations.md)。C++ 没有 `retryable` 成员，是否重试仍看 `category`。这个布尔值不随协议传递。也没有 `localized()` 或 `with_context()`：短句用 `fabot::format_error`，换语言渲染整段报告用 `fabot::format_diagnostic`，上下文字段由 SDK 写入 `diagnostics`。

## 失败原因与排查建议

`description` 和 `advice` 是 `ErrorDiagnostics` 的成员，挂在 `FabotError::diagnostics` 上。服务端拒绝（`diagnostics.manager_status` 非空），或诊断码在目录里有条目时，`description` 是失败原因，`advice` 是排查建议。目录没有这条码时，中文原因是「未知诊断码」，建议是「请根据以上关联 ID 检查 Manager 和组件日志」。

进程语言来自 `FABOT_LANG`，也可以用 `fabot::set_language`（同时改目录与诊断渲染）或 `fabot::client::set_diagnostic_language`（只改诊断渲染）。`zh` 与 `zh-CN` 为中文，其余为英文。字段里的文本是 `refresh()` 按进程语言写上的。`fabot::format_diagnostic(error, locale)` 用指定语言返回同一份报告，不改这条错误；`locale` 为空时用进程语言。`SdkError` 有同样的重载。

`message` 与 `SdkError::what()` 都是这份报告。中文里标签与值之间是全角空格，英文是两个半角空格。顺序为：

1. 首行 `0x%08X`。诊断码命中目录、且这次不是服务端拒绝时，同一行再跟上 fault id 和目录中的名称。
2. 失败原因（`diagnostics.description`）。
3. 有值的调用上下文，依次为：来源、失败阶段、调用、槽位、组件、实例、节点、具体原因、字段路径、期望值、实际值、资源、依赖、传输、端点、操作 ID、通道 ID、Trace ID、操作 Trace ID、请求 ID、Manager 状态、首个失败、详细信息，以及各超时（数值后带 ` ms`）。来源、失败阶段、具体原因显示成当前语言的标签。空字段不出现。
4. 最后一行是排查建议（`diagnostics.advice`）。

`fabot::format_error(error, locale)` 只返回目录里的失败原因短句，不含上下文和排查建议。未命中时回退到 `diagnostics.detail`（构造时的本地说明），不是 `message`——`message` 已经是整段报告。判断分支用 `code` 或 `category`，不要比较这些文本。

`summary()` 为 `0xXXXXXXXX`；`diagnostics.trace_id` 非空时再加一个空格和该 id。

## 拿诊断码

```cpp
auto resolved = robot._client().resolve("arm").get();
if (!resolved) {
    const auto& e = resolved.error();
    std::cerr << e.diagnostics.description << '\n'
              << e.diagnostics.advice << '\n'
              << e.summary() << '\n';
}
```

同步方法抛出的是 `SdkError`，字段相同：

```cpp
try {
    robot.chassis().servo_twist(0.2, 0.0, 0.0);
} catch (const fabot::client::SdkError& e) {
    std::cerr << e.diagnostics.description << '\n'
              << e.diagnostics.advice << '\n';
    std::cerr << fabot::format_diagnostic(e, "en");
}
```

## 重试

```cpp
for (int attempt = 0; attempt < 3; ++attempt) {
    auto r = robot._client().get_version().get();
    if (r) {
        break;
    }
    if (r.error().category != fabot::client::ErrorCategory::Timeout &&
        r.error().category != fabot::client::ErrorCategory::Unavailable) {
        break;                                  // 不可重试
    }
    std::this_thread::sleep_for(std::chrono::milliseconds{200 << attempt});
}
```

只对 `Timeout` / `TransportError` / `Unavailable` 退避重试；`InvalidArgument` / `NotFound` / `Unauthorized` 重试没有意义。C++ 不提供 `retryable`，按 `category` 判断即可。

## 常见本地错误

| 现象 | 原因 |
|------|------|
| `std::logic_error` | 在 I/O 线程上调了同步接口 |
| `std::logic_error`（Result 分支） | `value()` / `error()` 取错分支 |
| `std::invalid_argument` | `ClientOptions` 数值非正 |
| `std::runtime_error`（mock） | 未绑定钩子或通道未注入 stub |

## 相关

- [诊断码参考](../../reference/error-codes.md)：码表与分类
- [文本目录](./catalogs.md)：C++ 无 Catalogs 的替代
- [命令与长时操作](../basics/commands-operations.md)：Result 语义

## 相关


