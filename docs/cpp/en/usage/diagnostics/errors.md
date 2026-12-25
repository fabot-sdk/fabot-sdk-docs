---
title: Error Handling
status: draft
owner: fabot-core
updated: 2026-12-17
---

# Error Handling

The C++ error model: `FabotError`, `ErrorCategory`, the two-layer difference between sync and async, and retry strategy.

> This page pairs path-for-path with the [Python page](../../../python/usage/diagnostics/errors.md); the content here covers the C++ SDK.

## Two layers, two error shapes

| Layer | Failure form |
|-------|--------------|
| Product layer (sync proxy methods) | Throws `fabot::client::SdkError` (a `std::runtime_error`). `what()` is the full report; `code`, `category` and `diagnostics` are all present |
| Transport layer (`SystemClient` / `SlotHandle`) | Returns `Result<T>`; `error()` is a `FabotError` with `code`, `category` and `diagnostics` |

## FabotError

| Field | Meaning |
|-------|---------|
| `code` | The 32-bit diagnostic code |
| `message` | The full report rendered in the process language (below). The local note passed to the constructor is `diagnostics.detail` |
| `category` | Local classification, not carried on the wire |
| `diagnostics.description` | Failure reason, written in the current language when the server rejects the call or the code hits the catalog |
| `diagnostics.advice` | What to check next. Same conditions and language as `description` |
| `diagnostics.trace_id` | Trace id for correlating with robot-side logs |

The ten `ErrorCategory` values are in [Commands and Long-Running Operations](../basics/commands-operations.md). C++ has no `retryable` member; decide retries from `category`. That flag is never carried on the wire. There is no `localized()` and no `with_context()`: use `fabot::format_error` for the short sentence, `fabot::format_diagnostic` for the full report in another locale, and read call context from `diagnostics`, which the SDK fills in.

## Failure reason and advice

`description` and `advice` are members of `ErrorDiagnostics`, on `FabotError::diagnostics`. When the server rejects the call (`diagnostics.manager_status` is non-empty) or the diagnostic code hits the catalog, `description` is the failure reason and `advice` is what to check next. A code the catalog does not know uses the reason "Unknown diagnostic code" and the advice "Use the IDs above to check the Manager and component logs".

The process language comes from `FABOT_LANG`. `fabot::set_language` changes both the catalog and diagnostic rendering; `fabot::client::set_diagnostic_language` changes diagnostic rendering only. `zh` and `zh-CN` select Chinese, and any other value selects English. The text stored on the fields is what `refresh()` wrote for the process language. `fabot::format_diagnostic(error, locale)` returns the same report in the given locale and does not modify the error; an empty `locale` uses the process language. The same overload accepts `SdkError`.

Both `message` and `SdkError::what()` are this report. In Chinese the label and the value are separated by an ideographic space; in English, by two spaces. The order is:

1. A first line `0x%08X`. When the code hits the catalog and this is not a server rejection, the same line continues with the fault id and the catalog name.
2. The failure reason (`diagnostics.description`).
3. Call context that has a value, in order: source, stage, call, slot, component, instance, node, reason, field path, expected, actual, resource, dependency, transport, endpoint, operation id, channel id, trace id, operation trace id, request id, manager status, first failure, detail, then each timeout (the number followed by ` ms`). Source, stage and reason are shown as labels in the current language. Empty fields are omitted.
4. A last line with the advice (`diagnostics.advice`).

`fabot::format_error(error, locale)` returns only the catalog's short failure-reason sentence, without the context lines and without the advice. On a miss it falls back to `diagnostics.detail` (the local note from construction), not to `message` — `message` is already the full report. Branch on `code` or `category`, not on this text.

`summary()` is `0xXXXXXXXX`, plus a space and `diagnostics.trace_id` when that id is non-empty.

## Getting the diagnostic code

```cpp
auto resolved = robot._client().resolve("arm").get();
if (!resolved) {
    const auto& e = resolved.error();
    std::cerr << e.diagnostics.description << '\n'
              << e.diagnostics.advice << '\n'
              << e.summary() << '\n';
}
```

A synchronous method throws `SdkError`, with the same fields:

```cpp
try {
    robot.chassis().servo_twist(0.2, 0.0, 0.0);
} catch (const fabot::client::SdkError& e) {
    std::cerr << e.diagnostics.description << '\n'
              << e.diagnostics.advice << '\n';
    std::cerr << fabot::format_diagnostic(e, "en");
}
```

## Retrying

```cpp
for (int attempt = 0; attempt < 3; ++attempt) {
    auto r = robot._client().get_version().get();
    if (r) {
        break;
    }
    if (r.error().category != fabot::client::ErrorCategory::Timeout &&
        r.error().category != fabot::client::ErrorCategory::Unavailable) {
        break;                                  // not retryable
    }
    std::this_thread::sleep_for(std::chrono::milliseconds{200 << attempt});
}
```

Back off and retry only on `Timeout` / `TransportError` / `Unavailable`; retrying `InvalidArgument` / `NotFound` / `Unauthorized` achieves nothing. C++ has no `retryable` flag; use `category`.

## Common local errors

| Symptom | Cause |
|---------|-------|
| `std::logic_error` | A sync API was called on the I/O thread |
| `std::logic_error` (Result branch) | `value()` / `error()` called on the wrong alternative |
| `std::invalid_argument` | A non-positive value in `ClientOptions` |
| `std::runtime_error` (mock) | No hook bound, or a channel stub not injected |

## See also

- [Diagnostic Codes](../../reference/error-codes.md): the code table and classification
- [Text Catalogs](./catalogs.md): what replaces Catalogs in C++
- [Commands and Long-Running Operations](../basics/commands-operations.md): Result semantics

## See also
- [Diagnostic Codes](../../reference/error-codes.md): the code table and classification
- [Text Catalogs](./catalogs.md): what replaces Catalogs in C++
- [Commands and Long-Running Operations](../basics/commands-operations.md): Result semantics
