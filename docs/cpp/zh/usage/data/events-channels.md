---
title: 事件与数据通道
status: draft
owner: fabot-core
updated: 2026-12-31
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

公共平台事件：`fault_changed` / `lifecycle_changed`（槽位级）；`estop_changed` / `robot_state_changed` / `registry_changed` / `config_changed` / `service_state_changed` / `operation_changed` / `workload_changed` / `faults_changed` / `reset_pressed` / `sdk_connected` / `sdk_disconnected`（整机级）。`reset_pressed` 是整机复位按钮长按，事件为 `fabot::client::ResetPressedEvent`，载荷 `reset_pressed.chip` 与 `reset_pressed.line`。

`sdk_connected()` 的回调收到 `Result<fabot::client::SdkConnectedEvent>`，载荷在 `sdk_connected` 上：身份字段，加上 `manager_instance_id` 与 `revision`。`sdk_disconnected()` 的载荷是 `SdkDisconnected`，再加 `reason`、`last_seen_at_us` 与 `duration_ms`。身份字段是 `session_id`、`client_instance_id`、`client_id`、`sdk_version`、`sdk_language`、`runtime`、`client_type`、`app_name`、`app_version`、`transport`、`ip_source`、`endpoint`、`connected_at_us`。

当前在线会话用 `robot.manager().sdk_sessions()`，返回 `fabot::client::SdkSessions`。成员是 `manager_instance_id`、`revision`、`sampled_at_us`、`capacity`、`sessions`、`self_session_id`。每一行是 `SdkSession`：上面的身份字段，再加上 `client_ip`、`last_seen_at_us`、`lease_remaining_ms`。字段表见 [Robot 门面](../../reference/robot.md) 的 manager 节。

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

多相机或跨传感器取帧用 [FrameAlign](../../reference/skills/frame_align.md) 的 `bundles()`。保持相机出流。需要逐帧处理时选择 `reliable`，消费过慢可能产生背压。使用结束后及时释放通道。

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
