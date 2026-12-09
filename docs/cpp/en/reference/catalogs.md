---
title: Text Catalogs (no C++ API)
status: draft
description: The C++ SDK has no Catalogs text-catalog API. This page explains why, which situations need localized text, and three alternatives for readable text in a C++ application.
owner: fabot-core
updated: 2026-12-09
---

# Text Catalogs (no C++ API)

The Python SDK ships `Catalogs`, which maps diagnostic codes, log keys and metric names to localized text. **The C++ SDK has no such API** — a deliberate asymmetry between the two.

## Why it is missing

The text catalog is a snapshot embedded in the SDK release, distributed as a data package inside the Python wheel. The C++ archive carries only headers, one `libfabot_sdk.so` and the CMake config — not that text data. The diagnostic codes themselves are identical across both SDKs; only the code→text mapping is absent.

## When text is missing

| Situation | State on the C++ side |
|-----------|-----------------------|
| A sync call fails | Throws `std::runtime_error`; `what()` has the message and the code as `0x%08X` only |
| An async call fails | `Result::error()` has the full `code` / `message` / `category`, but still raw text |
| A slot fault snapshot | The fault bag carries codes, with no localized description |
| Logs / metrics | Passed through verbatim, not rendered |

## Three alternatives

### 1. Look codes up in the public table

The diagnostic-code layout and its domain / module split are identical to Python. During development, consult the [Python diagnostic code reference](../../python/reference/error-codes.md), or the [Python catalogs page](../../python/reference/catalogs.md) to see how a code renders.

### 2. Look them up on the robot host

The robot system renders codes for you: `fabot doctor`, `fabot logs` and the local console all display readable text. On site this is the fastest route — see [Robot System Operations](../../robot-system/operations.md).

### 3. Build a small table in your application

When your UI must show readable errors, maintain a table for the codes you actually use:

```cpp
const char* describe(std::uint32_t code)
{
    switch (code) {
    case 0x010E0001: return "resource busy";
    case 0x010E0002: return "invalid argument";
    // …
    default: return "unknown error";
    }
}
```

Two suggestions:

- Key on `code`, never on the `message` string — text changes between versions;
- Cover only the codes you display; fall back to a generic message per `ErrorCategory` for the rest, see [Diagnostic Codes](./error-codes.md).

## See also

- [Diagnostic Codes](./error-codes.md): code layout and classification
- [Error Handling](../usage/diagnostics/errors.md): the error model and retries
- [Python Catalogs](../../python/reference/catalogs.md): the Python implementation, for comparison
