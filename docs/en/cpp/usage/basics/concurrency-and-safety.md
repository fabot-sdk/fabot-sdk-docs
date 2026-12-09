---
title: Concurrency, Threading and Safety
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Concurrency, Threading and Safety

The C++ SDK thread model, servo safety, idempotency and reconnects.

> This page pairs path-for-path with the [Python page](../../../python/usage/basics/concurrency-and-safety.md); the content here covers the C++ SDK.

## Thread model

| Thread | Does | Constraint |
|--------|------|------------|
| Client I/O thread | Send/receive, decode, dispatch callbacks | **No synchronous APIs** |
| Your business thread | Call proxies, read Operations | Normal use |
| Channel renew threads | Automatic lease renewal (`channel_renew_threads`, default 2) | Internal |

Calling a synchronous API on the I/O thread throws `std::logic_error`. Ask whether you are on it:

```cpp
if (robot._client().is_client_thread()) {
    // synchronous calls are forbidden here
}
```

## The right way in callbacks

```cpp
auto token = robot.events().robot_state_changed().subscribe(
    [&queue](fabot::client::Result<fabot::client::RobotStateChangedEvent> event) {
        if (event) {
            queue.push(event.value().robot_state);   // copy or enqueue only
        }
    });
// business threads drain the queue and then call synchronous APIs
```

## Servo safety

- Servo commands (`servo_*`) are high-frequency: on failure stop sending rather than blindly retrying;
- Motion operations take the module's resource and queue, so concurrent `move_*` calls run in sequence, never in parallel;
- E-stop with `robot.estop().engage(reason, source)` and release per source — see the [whole-robot example](../../examples/robot.md).

## Idempotency and retries

| Case | Approach |
|------|----------|
| Read-like commands | Safe to retry |
| Write-like commands | Use `CallOptions::idempotency_key` |
| Starting an Operation | Confirm the previous attempt did not start (did you get an `id`?) |
| Transport errors | Back off, reconnect, re-resolve slots |

## Disconnects and reconnects

`Robot` does not reconnect automatically. After a drop, `connect` again and call `wait_ready` again. Connection state is subscribable:

```cpp
auto token = robot.connection().subscribe([](fabot::client::ConnectionState state) {
    // state.connected
});
```

## See also

- [Commands and Long-Running Operations](./commands-operations.md): the full thread-constraint description
- [Error Handling](../diagnostics/errors.md): retry strategies
- [Whole Robot example](../../examples/robot.md): e-stop accounting per source
