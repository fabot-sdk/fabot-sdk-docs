---
title: Commands and Long-Running Operations
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Commands and Long-Running Operations

The C++ SDK calling model: `Result` / `Future` error propagation, `CallOptions` timeouts, Operation handles, Channel streams and thread constraints. This is the most important page on the C++ side.

> This page pairs path-for-path with the [Python page](../../../python/usage/basics/commands-operations.md); the content here covers the C++ SDK.

## Two calling paths

| Layer | Entry | Error form |
|-------|-------|------------|
| Product | `fabot::Robot` and the slot proxies | Synchronous; throws `std::runtime_error` |
| Transport | `SystemClient` / `SlotHandle` | Returns `Future<Result<T>>`; never throws |

Use the product layer day to day; reach for the transport layer for async work, batching, or the diagnostic code.

## Result and Future

```cpp
template <typename ValueType>
class Result
{
public:
    bool has_value() const noexcept;
    explicit operator bool() const noexcept;
    ValueType& value();               // throws std::logic_error when this is an error
    FabotError& error();              // throws std::logic_error when this holds a value
};
```

`Future<T>` is just `std::future<Result<T>>`.

:::warning Taking the wrong alternative throws std::logic_error
`value()` / `error()` do not guard the branch, so always test `if (result)` first. `std::logic_error` signals a programming mistake, not a business error.
:::

## FabotError and ErrorCategory

| Field | Type | Meaning |
|-------|------|---------|
| `code` | `std::uint32_t` | Diagnostic code, sharing the Python catalog |
| `message` | `std::string` | Server text; the code as `0x%08X` when absent |
| `category` | `ErrorCategory` | Local classification, **not on the wire** |

`ErrorCategory` values: `InvalidArgument` / `NotFound` / `Timeout` / `ResourceConflict` / `Canceled` / `TransportError` / `ProtocolIncompatible` / `Unavailable` / `Unauthorized` / `Internal`.

### The sync layer drops the code

Product-layer failures throw `std::runtime_error{message}` with **no `code`**. For the code, use the transport layer:

```cpp
auto resolved = robot._client().resolve("arm").get();
if (!resolved) {
    const auto code = resolved.error().code;
}
```

## Timeouts

| Struct | Field | Default |
|--------|-------|---------|
| `ClientOptions` | `command_timeout` | 3000 ms |
| | `config_apply_timeout` | 10000 ms |
| `CallOptions` | `timeout` | 0 (falls back to the default) |
| `OperationOptions` | `timeout` / `resources` | 0 / empty |

Proxy timeouts are `std::chrono::milliseconds`; per-method defaults are on each module page.

## Operations

Long-running work returns a `*Operation` handle:

```cpp
class MoveJointOperation
{
public:
    const std::string& id() const noexcept;
    MoveJointOperationSnapshot get() const;      // blocking
    MoveJointOperationSnapshot cancel() const;   // blocking
    std::unique_ptr<fabot::client::codegen::OperationSubscription>
    on_event(std::function<void(MoveJointOperationEvent)> callback) const;
};
```

Snapshot fields: `operation_id` / `state` / `feedback` / `result` / `error` / `updated_at_us` / `sequence` / `is_terminal()`.

`OperationState`: `Unknown` / `Queued` / `Running` / `Succeeded` / `Failed` / `Canceled` / `Timeout`.

Polling form:

```cpp
auto op = robot.left_arm().move_joint(request);
auto snapshot = op.get();
while (!snapshot.is_terminal()) {
    std::this_thread::sleep_for(std::chrono::milliseconds{100});
    snapshot = op.get();
}
```

:::note Operations cannot be closed, only canceled
`*Operation` has no `close()`, and its destructor does not cancel the task. Call `cancel()` explicitly to stop one. The callback subscription is owned by the `OperationSubscription` from `on_event` and unsubscribes when dropped.
:::

## Channels

Data streams return a `*Channel`:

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

QoS is chosen when opening the channel:

| `QosProfile` | Semantics |
|--------------|-----------|
| `Latest` | Keep only the newest frame (depth 1). **The default** |
| `Realtime` | Realtime-first |
| `Reliable` | Reliable delivery |

The lease renews at `lease_ttl_ms / 3` (capped at 10 s); the subscription from `on_frame` is RAII and stops delivery when destroyed; the channel itself does not close on destruction.

## Threading

Event and channel callbacks run on the client I/O thread. **Calling any synchronous API there throws `std::logic_error`** — every proxy method, `close()`, `self_check()`, and the blocking Operation / Channel methods.

Keep callbacks lightweight and hand blocking work to your own thread.

## See also

- [Migrating from Python](../testing/migration.md): the calling-form comparison
- [Error Handling](../diagnostics/errors.md): the error model and retries
- [Events and Data Channels](../data/events-channels.md): subscription details
