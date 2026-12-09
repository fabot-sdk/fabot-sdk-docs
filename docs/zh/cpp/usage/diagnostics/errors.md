---
title: 错误处理
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 错误处理

C++ 的错误模型：`FabotError`、`ErrorCategory`、同步与异步两层的差异，以及重试策略。

> 本页与 [Python 文档同名页](../../../python/usage/diagnostics/errors.md) 逐路径对应，内容是 C++ SDK 的写法。

## 两层的错误形态

| 层 | 失败表现 |
|----|----------|
| 产品层（Proxy 同步方法） | 抛 `std::runtime_error`，只带 message |
| 传输层（`SystemClient` / `SlotHandle`） | 返回 `Result<T>`，带完整 `code` / `category` |

## FabotError

| 字段 | 说明 |
|------|------|
| `code` | 32 位诊断码 |
| `message` | 文本；未给时是 `0x%08X` |
| `category` | 本地分类，不随协议传递 |

`ErrorCategory` 十个取值见 [命令与长时操作](../basics/commands-operations.md)。

## 拿诊断码

```cpp
auto resolved = robot._client().resolve("arm").get();
if (!resolved) {
    const auto e = resolved.error();
    std::cerr << "0x" << std::hex << e.code << ' ' << e.message << '\n';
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

只对 `Timeout` / `TransportError` / `Unavailable` 退避重试；`InvalidArgument` / `NotFound` / `Unauthorized` 重试没有意义。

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


