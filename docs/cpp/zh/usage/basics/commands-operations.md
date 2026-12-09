---
title: 命令与长时操作
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 命令与长时操作

C++ SDK 的调用模型：`Result` / `Future` 的错误传递、`CallOptions` 超时、Operation 长时任务、Channel 数据流与线程约束。这是 C++ 侧最核心的一页。

> 本页与 [Python 文档同名页](../../../python/usage/basics/commands-operations.md) 逐路径对应，内容是 C++ SDK 的写法。

## 两条调用路径

| 层 | 入口 | 错误形态 |
|----|------|----------|
| 产品层 | `fabot::Robot` 与槽位 Proxy | 同步，失败抛 `std::runtime_error` |
| 传输层 | `SystemClient` / `SlotHandle` | 返回 `Future<Result<T>>`，不抛 |

日常用产品层；需要异步、批量或拿诊断码时用传输层。

## Result 与 Future

```cpp
template <typename ValueType>
class Result
{
public:
    bool has_value() const noexcept;
    explicit operator bool() const noexcept;
    ValueType& value();               // 失败时抛 std::logic_error
    FabotError& error();              // 成功时抛 std::logic_error
};
```

`Future<T>` 就是 `std::future<Result<T>>`。

:::warning 取错分支会抛 std::logic_error
`value()` / `error()` 不做容错分支，用之前必须 `if (result)`。`std::logic_error` 是编程错误，不是业务错误。
:::

## FabotError 与 ErrorCategory

| 字段 | 类型 | 说明 |
|------|------|------|
| `code` | `std::uint32_t` | 诊断码，与文本目录同源 |
| `message` | `std::string` | 服务端文本；未给时是 `0x%08X` |
| `category` | `ErrorCategory` | 本地分类，**不随协议传递** |

`ErrorCategory` 取值：`InvalidArgument` / `NotFound` / `Timeout` / `ResourceConflict` / `Canceled` / `TransportError` / `ProtocolIncompatible` / `Unavailable` / `Unauthorized` / `Internal`。

### 同步层丢码

产品层失败抛 `std::runtime_error{message}`，**不带 `code`**。要码就走传输层：

```cpp
auto resolved = robot._client().resolve("arm").get();
if (!resolved) {
    const auto code = resolved.error().code;
}
```

## 超时

| 结构 | 字段 | 默认 |
|------|------|------|
| `ClientOptions` | `command_timeout` | 3000 ms |
| | `config_apply_timeout` | 10000 ms |
| `CallOptions` | `timeout` | 0（回退缺省） |
| `OperationOptions` | `timeout` / `resources` | 0 / 空 |

各 Proxy 方法的超时是 `std::chrono::milliseconds`，默认值见各模块页。

## Operation

长时任务返回 `*Operation` 句柄：

```cpp
class MoveJointOperation
{
public:
    const std::string& id() const noexcept;
    MoveJointOperationSnapshot get() const;      // 阻塞
    MoveJointOperationSnapshot cancel() const;   // 阻塞
    std::unique_ptr<fabot::client::codegen::OperationSubscription>
    on_event(std::function<void(MoveJointOperationEvent)> callback) const;
};
```

快照字段：`operation_id` / `state` / `feedback` / `result` / `error` / `updated_at_us` / `sequence` / `is_terminal()`。

`OperationState`：`Unknown` / `Queued` / `Running` / `Succeeded` / `Failed` / `Canceled` / `Timeout`。

轮询写法：

```cpp
auto op = robot.left_arm().move_joint(request);
auto snapshot = op.get();
while (!snapshot.is_terminal()) {
    std::this_thread::sleep_for(std::chrono::milliseconds{100});
    snapshot = op.get();
}
```

:::note Operation 不能关闭，只能取消
`*Operation` 没有 `close()`，析构也不取消任务。要停就显式 `cancel()`。回调订阅由 `on_event` 返回的 `OperationSubscription` 持有，析构即退订。
:::

## Channel

数据流返回 `*Channel`：

```cpp
class JointChannel
{
public:
    const std::string& id() const noexcept;
    const fabot::client::codegen::ChannelDescriptor& descriptor() const noexcept;
    std::unique_ptr<fabot::client::codegen::ChannelSubscription>
    on_frame(std::function<void(JointChannelEvent)> callback) const;
    void renew() const;
    void close() const;
};
```

QoS 在开通道时指定：

| `QosProfile` | 语义 |
|--------------|------|
| `Latest` | 只留最新帧（深度 1）。**缺省** |
| `Realtime` | 实时优先 |
| `Reliable` | 可靠投递 |

租约按 `lease_ttl_ms / 3`（上限 10 秒）自动续期；`on_frame` 返回的订阅是 RAII 的，删掉即停收；通道本身不会在析构时自动关闭。

## 线程约束

事件与通道回调跑在客户端 I/O 线程上。**在该线程调任何同步 API 都会抛 `std::logic_error`**，包括所有 Proxy 方法、`close()`、`self_check()` 与 Operation / Channel 的阻塞方法。

回调里只做轻量处理，把阻塞调用交给自己的线程。

## 相关

- [从 Python 迁移](../testing/migration.md)：调用形态对照
- [错误处理](../diagnostics/errors.md)：错误模型与重试
- [事件与数据通道](../data/events-channels.md)：订阅细节
