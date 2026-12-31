---
title: Events and Data Channels
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Events and Data Channels

Two push mechanisms: events (single messages delivered to a callback) and channels (continuous streams with QoS and leases).

> This page pairs path-for-path with the [Python page](../../../python/usage/data/events-channels.md); the content here covers the C++ SDK.

## Events

Slot-level events come from `proxy.events()`; robot-wide ones from `robot.events()`. Both return typed event streams:

```cpp
auto token = robot.events().faults_changed().subscribe(
    [](fabot::client::Result<fabot::client::FaultsChangedEvent> event) {
        if (event) {
            // event.value().faults
        }
    });
```

Shared platform events: `fault_changed` / `lifecycle_changed` (slot level); `estop_changed` / `robot_state_changed` / `registry_changed` / `config_changed` / `service_state_changed` / `operation_changed` / `workload_changed` / `faults_changed` / `reset_pressed` / `sdk_connected` / `sdk_disconnected` (robot level). `reset_pressed` is a long press of the robot-wide reset button. The event is `fabot::client::ResetPressedEvent`, with `reset_pressed.chip` and `reset_pressed.line`.

`sdk_connected()` delivers `Result<fabot::client::SdkConnectedEvent>`. The payload is `sdk_connected`: the identity fields plus `manager_instance_id` and `revision`. `sdk_disconnected()` delivers `SdkDisconnected`, which adds `reason`, `last_seen_at_us` and `duration_ms`. The identity fields are `session_id`, `client_instance_id`, `client_id`, `sdk_version`, `sdk_language`, `runtime`, `client_type`, `app_name`, `app_version`, `transport`, `ip_source`, `endpoint` and `connected_at_us`.

Sessions currently online come from `robot.manager().sdk_sessions()`, which returns `fabot::client::SdkSessions`. Members are `manager_instance_id`, `revision`, `sampled_at_us`, `capacity`, `sessions` and `self_session_id`. Each row is an `SdkSession`: the identity fields above, plus `client_ip`, `last_seen_at_us` and `lease_remaining_ms`. The field table is in the manager section of [The Robot Facade](../../reference/robot.md).

Wildcard subscription uses `subscribe(callback, name, slot)`.

### The token is RAII

`SubscriptionToken` unsubscribes on destruction and is move-only. Do not keep a dangling reference past the callback's scope.

## Channels

```cpp
auto channel = robot.left_arm().joint();          // QosProfile::Latest
auto sub = channel.on_frame([](fabot::arm::JointChannelEvent event) {
    if (auto* frame = std::get_if<fabot::arm::JointChannelFrame>(&event)) {
        // frame->channel_id / sequence / timestamp_us / payload
    }
});
```

The event is `std::variant<Frame, OperationError>`: a decode failure arrives as `OperationError` rather than throwing.

Use [FrameAlign](../../reference/skills/frame_align.md) `bundles()` for multiple cameras or sensor types. Keep the cameras streaming. Choose `reliable` for frame-by-frame delivery. Slow consumers can cause backpressure. Release the channel when done.

### QoS

| `QosProfile` | Semantics |
|--------------|-----------|
| `Latest` | Keep only the newest frame, depth 1. The default |
| `Realtime` | Realtime-first |
| `Reliable` | Reliable delivery |

Use `Latest` for high-frequency streams (joints, camera); dropped frames are expected, not a fault.

### Leases

Channels hold a server-side lease, renewed automatically at `lease_ttl_ms / 3` (capped at 10 s). `close()` closes explicitly and returns the lease; destroying the `ChannelSubscription` from `on_frame` only stops delivery and does not close the channel.

## See also

- [Commands and Long-Running Operations](../basics/commands-operations.md): Channel classes and thread constraints
- [Status, Faults and Lifecycle](./status-faults.md): fault events and fault bags
- [Camera example](../../examples/camera.md): using the twelve channels

## See also
