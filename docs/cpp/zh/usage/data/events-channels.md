---
title: 事件与数据通道
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 事件与数据通道

两种推送：事件（单条消息，订阅回调）与通道（持续数据流，带 QoS 与租约）。

> 本页与 [Python 文档同名页](../../../python/usage/data/events-channels.md) 逐路径对应，内容是 C++ SDK 的写法。

## 事件

槽位级事件经 `proxy.events()`，整机级经 `robot.events()`。两者都返回类型化事件流：

```cpp
auto token = robot.events().faults_changed().subscribe(
    [](fabot::client::Result<fabot::client::FaultsChangedEvent> event) {
        if (event) {
            // event.value().faults
        }
    });
```

公共平台事件：`fault_changed` / `lifecycle_changed`（槽位级）；`estop_changed` / `robot_state_changed` / `registry_changed` / `config_changed` / `service_state_changed` / `faults_changed`（整机级）。

通配订阅用 `subscribe(callback, name, slot)`。

### Token 是 RAII

`SubscriptionToken` 析构即退订，move-only。不要在回调作用域之外留着悬空引用。

## 通道

```cpp
auto channel = robot.left_arm().joint();          // QosProfile::Latest
auto sub = channel.on_frame([](fabot::arm::JointChannelEvent event) {
    if (auto* frame = std::get_if<fabot::arm::JointChannelFrame>(&event)) {
        // frame->channel_id / sequence / timestamp_us / payload
    }
});
```

事件是 `std::variant<Frame, OperationError>`：解码失败以 `OperationError` 送达，不是抛异常。

### QoS

| `QosProfile` | 语义 |
|--------------|------|
| `Latest` | 只留最新帧，深度 1。缺省 |
| `Realtime` | 实时优先 |
| `Reliable` | 可靠投递 |

高频流（关节、相机）用 `Latest`；丢帧是预期行为，不要当故障。

### 租约

通道有服务端租约，按 `lease_ttl_ms / 3`（上限 10 秒）自动续期。`close()` 显式关闭并退还租约；`on_frame` 返回的 `ChannelSubscription` 析构只停收，不关通道。

## 相关

- [命令与长时操作](../basics/commands-operations.md)：Channel 类与线程约束
- [状态、故障与生命周期](./status-faults.md)：故障事件与故障袋
- [相机示例](../../examples/camera.md)：12 路通道的用法

## 相关
