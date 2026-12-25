---
title: Text Catalogs
status: draft
description: The C++ text catalog fabot::Catalogs. load binds the tables compiled into the SDK. format_error, format_fault, format_log, format_metric and format_event render codes and keys as short sentences. The full error report is format_diagnostic.
owner: fabot-core
updated: 2026-12-17
---

# Text Catalogs

C++ has `fabot::Catalogs`. `Catalogs::load()` binds the text tables compiled into the SDK. A failed call already carries its reason and advice on `diagnostics.description` / `advice`. The catalog turns diagnostic codes, log keys, metric names and event names into short sentences. The full error report is `fabot::format_diagnostic`; see [Error Handling](../usage/diagnostics/errors.md).

## Loading

```cpp
auto catalogs = fabot::Catalogs::load("zh-CN");
catalogs.set_language("en");

auto& shared = fabot::Catalogs::default_catalogs();
fabot::set_language("zh-CN");  // process default and default_catalogs()
```

An empty language uses the process default (`FABOT_LANG`, otherwise `en`). `zh` falls through to `zh-CN`, then to `en`.

## Lookup

| Method | On a miss |
|--------|-----------|
| `format_error(code, fallback, locale)` | The fallback when it is non-empty, otherwise `0x` plus 8 hex digits |
| `format_error(error, locale)` | Falls back to `diagnostics.detail`, not `message` |
| `format_fault(code or a record with code)` | Uses the record's `message` as the fallback when it has one |
| `format_log` / `format_metric` / `format_event` | Returns the key or the name |

The free functions `fabot::format_error` and the rest are the same methods on `Catalogs::default_catalogs()`.

`format_error` is the short reason and does not include `advice`. Print the full report — reason, context, advice on the last line — with `fabot::format_diagnostic(error, locale)`. `SdkError::what()` on a failed sync call is already that report.

## See also

- [Diagnostic Codes](./error-codes.md): code layout and classification
- [Error Handling](../usage/diagnostics/errors.md): `description`, `advice` and `format_diagnostic`
- [Python Catalogs](../../python/reference/catalogs.md): the same tables from Python
