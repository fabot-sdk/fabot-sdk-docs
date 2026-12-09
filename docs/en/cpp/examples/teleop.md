---
title: Teleop Example
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Teleop Example

Starting and stopping a joystick teleoperation session through `robot.teleop()`.

> This page pairs with the [Python example](../../python/reference/teleop.md). The full API table is in [Teleop Example](../reference/teleop.md).

## Start a session

```cpp
auto op = robot.teleop().start_joystick_control();
// The session lives as long as this Operation runs
```

`start_joystick_control` returns an Operation: once the session is established it keeps running until you stop or cancel it.

## Stop explicitly

```cpp
const auto outcome = robot.teleop().stop_joystick_control();
if (!outcome.success) {
    std::cerr << outcome.status_message << '\n';
}
```

## Cancel the session

```cpp
auto snapshot = op.cancel();
if (snapshot.state == fabot::client::codegen::OperationState::Canceled) {
    // session cancelled
}
```

:::note The product may not ship `joy`
Starting teleop can report "service not deployed", depending on the model and release configuration. That is a deployment issue, not an SDK usage issue.
:::

## See also

- [Teleop](../reference/teleop.md)
- [Commands and Long-Running Operations](../usage/basics/commands-operations.md): Operation lifetime
