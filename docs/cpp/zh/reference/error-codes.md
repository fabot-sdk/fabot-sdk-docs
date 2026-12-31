---
title: 诊断码参考
status: draft
description: C++ SDK 的诊断码：FabotError.code 的编码结构、ErrorCategory 分类、在 C++ 中获取诊断码，以及用 fabot::Catalogs 与 format_diagnostic 查文案的做法。
owner: fabot-core
updated: 2026-12-30
---

# 诊断码参考

C++ SDK 与 Python 共用同一套 32 位诊断码；C++ 同样提供 `fabot::Catalogs` 与 `fabot::format_diagnostic` 用于本地化渲染，编码结构与处置策略两端完全一致。

## 编码结构

诊断码是 32 位整数，按域 / 模块 / 序号分段：

| 位段 | 含义 |
|------|------|
| 高字节 | 领域（domain） |
| 次字节 | 模块（module） |
| 低 16 位 | 该模块内序号 |

域的划分与模块归属与 Python 完全一致，见 [Python 诊断码参考](../../python/reference/error-codes.md) 的「领域」「模块」两张表。C++ 侧不需要另记一份。

## 在 C++ 里拿到诊断码

同步层抛 `fabot::client::SdkError`（`std::runtime_error` 子类），`code` 与失败原因、排查建议都在，见 [错误处理](../usage/diagnostics/errors.md)。传输层同样能读到码：

```cpp
auto resolved = robot._client().resolve("arm").get();
if (!resolved) {
    const auto error = resolved.error();
    std::cout << "0x" << std::hex << error.code << ' '
              << static_cast<int>(error.category) << ' '
              << error.message << '\n';
}
```

`FabotError` 的字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| `code` | `std::uint32_t` | 32 位诊断码 |
| `message` | `std::string` | 渲染后的完整报告。失败原因与排查建议见 [错误处理](../usage/diagnostics/errors.md) |
| `category` | `ErrorCategory` | 客户端本地分类，**不随协议传递** |

`ErrorCategory` 的 10 个取值与含义见 [命令与长时操作](../usage/basics/commands-operations.md) 的错误一节。

## 查文案

短句用 `fabot::Catalogs::load()` 的 `format_error`，整段报告用 `fabot::format_diagnostic`，见 [文本目录 Catalogs](./catalogs.md)。下面三种做法仍可用：

| 做法 | 适用 |
|------|------|
| 用码查 [Python 诊断码参考](../../python/reference/error-codes.md) | 开发期对照；码表两套 SDK 共用 |
| 在机器人主机上 `fabot doctor` 或查日志 | 现场定位，机器人系统会把码渲染成文本 |
| 自己按码维护一张文案表 | 需要在应用界面上展示可读错误时 |

应用侧建议：把 `code` 原样记进日志（它是稳定标识），把 `message` 只当辅助信息——服务端文本可能随版本变化。

## 处置策略

按 `category` 分流：

| category | 建议 |
|----------|------|
| `Timeout` / `TransportError` / `Unavailable` | 可重试；退避后重连 |
| `ResourceConflict` | 等占用方释放，或改用排队 |
| `InvalidArgument` | 不重试，修参数 |
| `NotFound` / `Unauthorized` | 不重试，修配置或权限 |
| `ProtocolIncompatible` | 两端版本不一致，先对齐版本 |
| `Canceled` | 调用方主动取消，不算故障 |
| `Internal` | 记录完整码与上下文，报给支持 |

`0x010E0005` 表示操作不受支持。仅凭该码无法判断机型。若 [机械臂](./arm.md#get_enable) 的使能查询或切换返回远端条件 `rokae_arm_enable_unsupported`，表示络石驱动不支持该操作，重试不会生效。

## 相关

- [错误处理](../usage/diagnostics/errors.md)：完整错误模型与重试写法
- [Python 诊断码参考](../../python/reference/error-codes.md)：码表与文案
- [命令与长时操作](../usage/basics/commands-operations.md)：`Result` 与同步层的差异
