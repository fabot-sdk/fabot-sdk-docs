---
title: Text Catalogs
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Text Catalogs

C++ has no `Catalogs` API. This page covers what is missing, when text is absent, and three alternatives.

> This page pairs path-for-path with the [Python page](../../../python/usage/diagnostics/catalogs.md); the content here covers the C++ SDK.

## Bottom line

Python's `Catalogs` maps diagnostic codes, log keys and metric names to localized text. **C++ has no such API**: the archive carries headers, one `libfabot_sdk.so` and the CMake config — not a text-data snapshot.

## When text is missing

| Situation | C++ behaviour |
|-----------|---------------|
| A sync call fails | `std::runtime_error::what()` has the message and the `0x%08X` code only |
| An async call fails | `Result::error()` has the full code and text, but still the raw message |
| Fault bags | Codes, with no localized description |
| Logs / metrics | Passed through verbatim |

## Three alternatives

1. **Use the public code table**: the code layout and domain / module split match Python, so during development consult [Diagnostic Codes](../../reference/error-codes.md) and the [Python catalogs page](../../../python/reference/catalogs.md).
2. **Look them up on the robot host**: `fabot doctor`, `fabot logs` and the local console render the text — see [Robot System Operations](../../../robot-system/operations.md).
3. **Build a small table in your application**: maintain a `switch` for the codes you use, keyed on `code` rather than matching `message`.

```cpp
const char* describe(std::uint32_t code)
{
    switch (code) {
    case 0x010E0001: return "resource busy";
    case 0x010E0002: return "invalid argument";
    default: return "unknown error";
    }
}
```

## See also

- [Diagnostic Codes](../../reference/error-codes.md)
- [Error Handling](./errors.md)
- [Python Catalogs](../../../python/reference/catalogs.md): for comparison

## See also


