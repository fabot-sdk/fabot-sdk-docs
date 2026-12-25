---
title: Error Handling
status: draft
owner: fabot-core
updated: 2026-12-17
---

# Error Handling

Every failed SDK call raises `FabotError` or a subclass. This page covers the hierarchy, error fields and diagnostic codes, how Commands and Operations surface failures, and retry guidance. Localized text is in [Catalogs](./catalogs.md).

## Hierarchy and fields

`FabotError` is the base of every SDK error (defined in `fabot.core.error`, importable from `fabot`). Each instance carries:

| Field | Type | Description |
|-------|------|-------------|
| `code` | `int` | 32-bit diagnostic code, usually shown as `0x` hex |
| `category` | `ErrorCategory \| None` | Construction tag used to pick the concrete subclass; **not carried on the wire**, so decoded errors may have `None` |
| `message` | `str` | Local technical text, produced only on this host and never transmitted |
| `retryable` | `bool` | Whether the call may safely be repeated; derived from the concrete type |
| `trace_id` | `str` | Trace id for correlating with robot-side logs |
| `diagnostics.description` | `str` | Failure reason, filled in the current language when the server rejects the call or the code hits the catalog |
| `diagnostics.advice` | `str` | What to check next. Same conditions and language as `description` |

`retryable` is `True` for `Timeout`, `ResourceConflict`, `TransportError` and `Unavailable`. `message` is local only: errors coming back from the robot carry a diagnostic code and the text is rendered from [Catalogs](./catalogs.md), so never branch on the `message` text.

## Failure reason and advice

`description` and `advice` live on `err.diagnostics`. When the server rejects the call (`diagnostics.manager_status` is non-empty) or the diagnostic code hits the catalog, `description` is the failure reason and `advice` is what to check next. A code the catalog does not know uses the reason "Unknown diagnostic code" and the advice "Use the IDs above to check the Manager and component logs". The language follows the current locale: the process language comes from `FABOT_LANG` or `fabot.set_language`; `zh` and `zh-CN` select Chinese, and any other value selects English.

```python
from fabot import FabotError, format_diagnostic

try:
    robot.chassis.servo_twist(vx=0.3, vy=0.0, timeout_ms=500)
except FabotError as err:
    print(err.diagnostics.description)    # failure reason
    print(err.diagnostics.advice)         # what to check next
    print(err.summary())                  # 0xXXXXXXXX trace_id
    print(format_diagnostic(err, "en"))   # full report in one locale; err is unchanged
```

`str(err)` is that full report. Labels and values are separated by two spaces, in this order:

1. A first line `0xXXXXXXXX`. When the code hits the catalog and this is not a server rejection, the same line continues with the fault id and the catalog name.
2. The failure reason (`diagnostics.description`).
3. Call context that has a value, in order: source, stage, call, slot, component, instance, node, reason, field path, expected, actual, resource, dependency, transport, endpoint, operation id, channel id, trace id, operation trace id, request id, manager status, first failure, detail, then each timeout (the number followed by ` ms`). Source, stage and reason are shown as labels in the current language. Empty fields are omitted.
4. A last line with the advice (`diagnostics.advice`).

`err.localized(locale)` is the same call as `Catalogs.format_error`: the catalog's short failure-reason sentence only, without the context lines and without the advice. Branch on `code` or on the concrete type, not on the text of `description`, `advice` or `message`.

`with_context(**context)` records facts the caller knows. Empty fields are filled in; a more specific observation already stored is left as it is. `origin` is the exception: a non-empty value replaces it. The method returns the same error and renders it again in the current language, so `description` and `advice` update with that render.

`summary()` is `0xXXXXXXXX`, plus a space and `trace_id` when one is present. `retryable` is still derived from the concrete type and is never carried on the wire.

The `description` and `advice` attributes match the language of the last render on this object (construction, `str(err)`, `with_context`). `format_diagnostic(err, locale)` returns the text for that locale and does not change the error or the process language.

## Categories

`ErrorCategory` is a construction tag; `FabotError.__new__` dispatches on it to a concrete subclass. So you can catch either the precise subclass or the base:

| Category | Subclass | Typical case |
|----------|----------|--------------|
| `InvalidArgument` | `InvalidArgument` | Invalid parameters |
| `NotFound` | `NotFound` | Missing slot or resource (`AdapterUnbound`) |
| `Timeout` | `Timeout` | Call timed out (also a built-in `TimeoutError`) |
| `ResourceConflict` | `ResourceConflict` | Resource busy; `ConfigurationConflict` |
| `Canceled` | `Canceled` | Operation canceled |
| `TransportError` | `TransportError` | Transport failure |
| `ProtocolIncompatible` | `ProtocolIncompatible` | Incompatible protocol version |
| `Unavailable` | `Unavailable` | Peer unavailable |
| `Unauthorized` | `Unauthorized` | Authentication failed |
| `Internal` | `Internal` | Server-side internal error |

```python
from fabot import FabotError

try:
    robot.chassis.servo_twist(vx=0.3, vy=0.0, timeout_ms=500)
except FabotError as err:
    print(hex(err.code), err.category, err.retryable, err.trace_id)
```

### Specialized subclasses

| Exception | Inherits | When |
|-----------|----------|------|
| `ClientThreadError` | `InvalidArgument` | A blocking API called on the SDK I/O thread, see [Events & Data Channels](../data/events-channels.md) |
| `AdapterUnbound` | `NotFound` | Slot has no adapter bound, see [Connection & Robot Entry](../basics/connection.md) |
| `AdapterMismatch` | `InvalidArgument` | `as_adapter()` target does not match the bound adapter |
| `ConfigurationConflict` | `ResourceConflict` | Config CAS conflict, see [Configuration](../configuration/configuration.md) |
| `FrameError` family | `FabotError` plus mixins | Coordinate-frame failures, see [Frames & Transforms](../data/frames.md) |

`FrameError` subclasses also inherit a semantic base: `FrameNotFoundError` / `FrameConnectivityError` are `NotFound`, `FrameMismatchError` / `FrameCycleError` / `InvalidFrameNameError` / `InvalidQuaternionError` are `InvalidArgument`, and `FrameTimeoutError` is `Timeout`. Catching the semantic base therefore covers the analogous frame failures too.

## Diagnostic codes

Diagnostic codes are 32-bit integers segmented by the high byte (`0x01` platform and runtime, `0x07` SDK client, …); the code-to-text mapping lives in the catalog. Judge failures by `code` or `category`, never by `message`; render text with `Catalogs.format_error`, see [Catalogs](./catalogs.md).

```python
print(hex(err.code))                    # diagnostic code
print(catalogs.format_error(err))       # localized text
print(err.localized("zh-CN"))           # same logic
```

## Commands versus Operations

- **Command** (synchronous request/response): a failure raises a `FabotError` subclass immediately. Timeouts raise `Timeout`; the default comes from each capability page and can be overridden by `ClientOptions.command_timeout_ms` and the per-call `timeout_ms`.
- **Operation** (long-running): the handle returns immediately. Submission failures (invalid parameters, resource conflicts, `reject`-policy contention) raise at the call site; runtime failures **do not raise** and are read from the terminal snapshot — when `snapshot.state` is `Failed` / `Canceled` / `Timeout`, read `snapshot.error`:

```python
from fabot.core import OperationState

op = robot.chassis.move_station(1)
snapshot = op.get(timeout=30.0)
if snapshot.state == OperationState.Failed:
    err = snapshot.error            # FabotError describing the failure
    print(hex(err.code), err.message, err.trace_id)
    print(err.diagnostics.description, err.diagnostics.advice)
```

`op.wait()` is the other style: it blocks to the terminal state and raises on failure (`Failed` raises `FabotError`, `Canceled` raises `Canceled`, `Timeout` raises `Timeout`), returning `result` on success.

The Command / Operation model itself is in [Commands & Operations](../basics/commands-operations.md).

## Retry strategy

- Errors with `retryable == True` (`Timeout` / `Unavailable` / `TransportError` / `ResourceConflict`) can be retried with exponential backoff, bounded by total time or attempt count.
- `InvalidArgument`, `ProtocolIncompatible` and friends are not retryable: fix the call, or check SDK and platform version compatibility (see [Version Compatibility](../../../robot-system/compatibility.md)).
- `ConfigurationConflict` is a special case: it subclasses `ResourceConflict`, so `retryable` is actually `True`, but do not replay the same call — re-`get()`, merge your change (`merge_touched`) and `apply()` again, see [Configuration](../configuration/configuration.md).
- Stale-slot errors (for example an instance replaced underneath you) trigger one internal re-resolve in the SDK; the application should not repeat that.

## Common local errors

- `ClientThreadError`: a blocking API called on the SDK I/O thread (event callback), see [Events & Data Channels](../data/events-channels.md).
- `AdapterUnbound` / `AdapterMismatch`: `as_adapter()` / `get_config()` hit an unbound slot, or the requested adapter type differs from the bound one, see [Connection & Robot Entry](../basics/connection.md).
- Transport errors: `Unavailable` / `TransportError` / `Timeout`, all `retryable=True`; see [Troubleshooting](../../troubleshooting.md) for connection problems.
- Frame errors: `FrameNotFoundError` / `FrameConnectivityError` and friends, see [Frames & Transforms](../data/frames.md).
