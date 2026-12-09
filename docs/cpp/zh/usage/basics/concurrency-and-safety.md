---
title: 并发、线程与安全
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 并发、线程与安全

C++ SDK 的线程模型、伺服安全、幂等与重连。

> 本页与 [Python 文档同名页](../../../python/usage/basics/concurrency-and-safety.md) 逐路径对应，内容是 C++ SDK 的写法。

## 线程模型

| 线程 | 做什么 | 约束 |
|------|--------|------|
| 客户端 I/O 线程 | 收发、解码、派发回调 | **不能调同步 API** |
| 你的业务线程 | 调 Proxy、读 Operation | 正常使用 |
| 通道续租线程 | 自动续租（`channel_renew_threads`，默认 2） | 内部使用 |

在 I/O 线程上调同步 API 抛 `std::logic_error`。判断当前是否在 I/O 线程：

```cpp
if (robot._client().is_client_thread()) {
    // 这里不能调同步接口
}
```

## 回调里的正确写法

```cpp
auto token = robot.events().robot_state_changed().subscribe(
    [&queue](fabot::client::Result<fabot::client::RobotStateChangedEvent> event) {
        if (event) {
            queue.push(event.value().robot_state);   // 只拷贝/入队
        }
    });
// 业务线程从 queue 取出后再调同步接口
```

## 伺服安全

- 伺服命令（`servo_*`）是高频指令，失败要立即停止下发，不要盲目重试；
- 运控操作共享资源并排队，同时下发的多个 `move_*` 会依次执行，不会并行；
- 急停用 `robot.estop().engage(reason, source)`，并按来源撤回，见 [整机示例](../../examples/robot.md)。

## 幂等与重试

| 场景 | 做法 |
|------|------|
| 读类命令 | 可安全重试 |
| 写类命令 | 用 `CallOptions::idempotency_key` 保证幂等 |
| Operation 启动 | 重试前先确认前一次是否已启动（`id` 是否拿到） |
| 传输错误 | 退避后重连，重连后重新解析槽位 |

## 断连与重连

`Robot` 不自动重连。连接断开后需要重新 `connect` 并重新 `wait_ready`；连接状态可订阅：

```cpp
auto token = robot.connection().subscribe([](fabot::client::ConnectionState state) {
    // state.connected
});
```

## 相关

- [命令与长时操作](./commands-operations.md)：线程约束的完整说明
- [错误处理](../diagnostics/errors.md)：重试策略
- [整机示例](../../examples/robot.md)：急停按来源分账

## 相关

- [命令与长时操作](./commands-operations.md)：线程约束的完整说明
- [错误处理](../diagnostics/errors.md)：重试策略
- [整机示例](../../examples/robot.md)：急停按来源分账
