---
title: Troubleshooting
status: draft
owner: fabot-core
updated: 2026-12-17
---

# Troubleshooting

C++ troubleshooting organised by symptom. General approach: a failing sync call throws `fabot::client::SdkError` (a `std::runtime_error`); the code is `code`, and the failure reason and advice are `diagnostics.description` and `diagnostics.advice` (the transport layer exposes the same fields on `Result::error()`), see [Error Handling](./usage/diagnostics/errors.md). Use `robot.status()` for robot state and `robot.faults()` for faults.

## Cannot connect

When the `Result` from `fabot::Robot::connect(...).get()` is false, read `error()` first:

| `category` | Likely cause | What to check |
|------------|--------------|---------------|
| `TransportError` / `Unavailable` / `Timeout` | Network down, control plane not running, port blocked | Verify the endpoint and port (7557 by default); run `fabot status` on the robot host; open the firewall |
| `Unauthorized` | Authentication failed | Check `ClientConfig.auth_token` |
| `ProtocolIncompatible` | Version mismatch | Move both sides to the same version — see [Version Compatibility](../robot-system/compatibility.md) |

## Link or run-time library not found

- Installed into a non-default prefix? Pass `-DCMAKE_PREFIX_PATH=DIR` to CMake;
- `libfabot_sdk.so` not found at run time? The default prefix runs `ldconfig` after install; a custom prefix relies on `RUNPATH($ORIGIN)`, so keep the library in the installed `lib/` rather than copying it elsewhere.

## `wait_ready` never returns

- The slot is not enabled, not marked essential, or has no bound adapter — `wait_ready` only waits for slots satisfying all three;
- Narrow it explicitly: `robot.wait_ready({"left_arm"})`;
- Inspect `robot.status().health` and `robot.faults()` to find the failing domain.

## A call throws std::logic_error

Three sources:

| Source | Meaning |
|--------|---------|
| A synchronous API was called on the I/O thread | Move the blocking call to your own thread |
| `Result::value()` / `error()` called on the wrong alternative | Test `if (result)` first |
| `value()` called on a `Result` with no value | Same as above |

## An Operation stays Queued

Its resource is held. Motion operations take the module's resource and queue — while a previous `move_*` runs, the next one waits. Check the previous terminal state, or `cancel()` it.

## A channel delivers no frames

| Symptom | Cause |
|---------|-------|
| Opening the channel reports `is not stubbed` | Under mock, no subscribe stub was injected — see [Mock](./usage/testing/mock.md) |
| A frame schema mismatch throws `runtime_error` | Client and robot payload versions differ; align them |
| Frames arrive but sparsely | QoS is `Latest`, so a slow consumer drops old frames; use `Reliable` when you need all of them |

## The lift or camera does not respond

Check slot usability first:

```cpp
if (!robot.lift().health().is_usable) {
    // lifecycle is not Active, or health is Fault / Fatal
    const auto lifecycle = robot.lift().get_lifecycle();
    const auto faults = robot.lift().get_faults();
}
```

## See also

- [Error Handling](./usage/diagnostics/errors.md): the error model
- [Diagnostic Codes](./reference/error-codes.md): the code table
- [Robot System Operations](../robot-system/operations.md): on-site commands and console
