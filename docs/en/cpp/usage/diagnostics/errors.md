---
title: Error Handling
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Error Handling

The C++ error model: `FabotError`, `ErrorCategory`, the two-layer difference between sync and async, and retry strategy.

> This page pairs path-for-path with the [Python page](../../../python/usage/diagnostics/errors.md); the content here covers the C++ SDK.

## Two layers, two error shapes

| Layer | Failure form |
|-------|--------------|
| Product layer (sync proxy methods) | Throws `std::runtime_error` with the message only |
| Transport layer (`SystemClient` / `SlotHandle`) | Returns `Result<T>` with the full `code` / `category` |

## FabotError

| Field | Meaning |
|-------|---------|
| `code` | The 32-bit diagnostic code |
| `message` | Text; the code formatted as `0x%08X` when none was supplied |
| `category` | Local classification, not carried on the wire |

The ten `ErrorCategory` values are in [Commands and Long-Running Operations](../basics/commands-operations.md).

## Getting the diagnostic code

```cpp
auto resolved = robot._client().resolve("arm").get();
if (!resolved) {
    const auto e = resolved.error();
    std::cerr << "0x" << std::hex << e.code << ' ' << e.message << '\n';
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

Back off and retry only on `Timeout` / `TransportError` / `Unavailable`; retrying `InvalidArgument` / `NotFound` / `Unauthorized` achieves nothing.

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
