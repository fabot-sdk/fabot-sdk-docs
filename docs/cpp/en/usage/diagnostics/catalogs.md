---
title: Text Catalogs
status: draft
owner: fabot-core
updated: 2026-12-30
---

# Text Catalogs

C++ has `fabot::Catalogs`. `Catalogs::load()` binds the text tables compiled into the SDK. The failure reason and advice are on `diagnostics.description` / `advice`. Short sentences come from `format_error` and the other formatters; the full report is `format_diagnostic`. The API is in [Text Catalogs](../../reference/catalogs.md).

> This page pairs path-for-path with the [Python page](../../../python/usage/diagnostics/catalogs.md); the content here covers the C++ SDK.

## Bottom line

```cpp
auto catalogs = fabot::Catalogs::load("zh-CN");
const auto reason = catalogs.format_error(error);
const auto report = fabot::format_diagnostic(error, "zh-CN");
```

An empty language uses the process default (`FABOT_LANG`, otherwise `en`). The free function `fabot::format_error` uses `Catalogs::default_catalogs()`.

## Where the text comes from

| Situation | C++ |
|-----------|-----|
| A sync call fails | Throws `fabot::client::SdkError`; `what()` is already the full report |
| An async call fails | `Result::error().diagnostics` carries `description` / `advice` |
| A short sentence for a code | `format_error` / `format_fault` |
| Logs / metrics / events | `format_log` / `format_metric` / `format_event` |

## Three alternatives

1. **Use the public code table**: the code layout and domain / module split match Python, so during development consult [Diagnostic Codes](../../reference/error-codes.md) and the [Python catalogs page](../../../python/reference/catalogs.md).
2. **Look them up on the robot host**: `fabot doctor`, `fabot obs logs` and the local console render the text — see [Robot System Operations](../../../robot-system/operations.md).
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


