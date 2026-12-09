---
title: Teleop
status: draft
description: C++ teleop interface: starting and stopping a joystick session.
owner: fabot-core
updated: 2026-12-09
---

# Teleop

> One capability module of the C++ reference, structurally paired with the [Python page](../../python/reference/teleop.md) of the same name.

Establishing and stopping a joystick teleoperation session. No property access, no channels.

### Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `start_joystick_control` | Operation | — | Start a joystick session |
| `stop_joystick_control` | Command | 10000 ms | Stop the session, returns `Outcome` |

Operation classes: `StartJoystickControlOperation`.

:::note The product does not ship `joy` today
Starting teleop can report "service not deployed", depending on the model and release configuration. That is a deployment issue, not an SDK usage issue.
:::

## See also

- [C++ API Reference Overview](./index.md)
