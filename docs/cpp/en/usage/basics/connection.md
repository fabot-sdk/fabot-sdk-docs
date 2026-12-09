---
title: Connection and the Robot Entry
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Connection and the Robot Entry

`fabot::Robot` is the C++ SDK entry point. This page covers connecting, waiting for readiness, connection state and slot access.

> This page pairs path-for-path with the [Python page](../../../python/usage/basics/connection.md); the content here covers the C++ SDK.

## Connecting

Two overloads, both returning `fabot::client::Future<Robot>`, i.e. `std::future<Result<Robot>>`:

```cpp
// Address and port
auto future = fabot::Robot::connect("127.0.0.1", 7557);

// Or a ClientConfig
fabot::client::ClientConfig config;
config.client_id = "my_app";
auto future2 = fabot::Robot::connect(config);
```

Take the result:

```cpp
auto result = future.get();
if (!result) {
    std::cerr << "connect failed: " << result.error().message << '\n';
    return 1;
}
auto robot = std::move(result.value());
```

:::warning Robot is move-only
`Robot`'s copy constructor and assignment are deleted. Hold it via `std::move(result.value())`; pass it between functions as `Robot&&` or by return value.
:::

## Client options

| Field | Default | Meaning |
|-------|---------|---------|
| `resolve_timeout` | 1000 ms | Slot resolution and directory reads |
| `command_timeout` | 3000 ms | Default for ordinary commands |
| `config_apply_timeout` | 10000 ms | ApplyConfig waits out a slot move |
| `resolve_cache_ttl` | 30000 ms | Resolution cache lifetime |
| `channel_renew_threads` | 2 | Threads renewing channel leases |

Every numeric field must be positive, or construction throws `std::invalid_argument`.

## Waiting for readiness

```cpp
robot.wait_ready();                       // enabled, essential, bound slots
robot.wait_ready({"left_arm"});           // only the named slots
```

`wait_ready` only considers slots that are `enabled && essential && adapter_id`; capabilities that are not installed are skipped silently.

## Connection state

```cpp
std::cout << robot.connection().connected() << '\n';

auto token = robot.connection().subscribe([](fabot::client::ConnectionState state) {
    // state.connected
});
```

## Slot access

A slot is a **method**, not a property, and it resolves on touch:

```cpp
if (robot.has_adapter("screen")) {
    robot.screen().show_text("hello");
}
```

Do not use `has_adapter` to judge usability — it ignores lifecycle. Use `health().is_usable`.

## Closing

C++ has no `with` equivalent, so call `close()` explicitly before leaving:

```cpp
robot.close();
```

## See also

- [The Robot Facade](../../reference/robot.md): every robot-wide entry
- [Commands and Long-Running Operations](./commands-operations.md): `Result` and errors
- [Migrating from Python](../testing/migration.md): connection-form differences
