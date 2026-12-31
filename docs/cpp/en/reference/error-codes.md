---
title: Diagnostic Codes
status: draft
description: C++ SDK diagnostic codes — the 32-bit FabotError.code layout, ErrorCategory classification, reading codes in C++, and rendering text with fabot::Catalogs and format_diagnostic.
owner: fabot-core
updated: 2026-12-30
---

# Diagnostic Codes

C++ and Python share one set of 32-bit diagnostic codes. C++ also ships `fabot::Catalogs` and `fabot::format_diagnostic` for localized rendering; the bit layout and handling rules are identical on both sides.

## Code layout

A diagnostic code is a 32-bit integer split into domain / module / sequence:

| Bits | Meaning |
|------|---------|
| High byte | Domain |
| Second byte | Module |
| Low 16 bits | Sequence within that module |

Domains and module assignments match Python exactly — see the "Domains" and "Modules" tables in the [Python diagnostic code reference](../../python/reference/error-codes.md). There is no separate C++ list.

## Getting the code in C++

The sync layer throws `fabot::client::SdkError` (a `std::runtime_error`) carrying the `code` plus the failure reason and advice; see [Error Handling](../usage/diagnostics/errors.md). The transport layer exposes the code as well:

```cpp
auto resolved = robot._client().resolve("arm").get();
if (!resolved) {
    const auto error = resolved.error();
    std::cout << "0x" << std::hex << error.code << ' '
              << static_cast<int>(error.category) << ' '
              << error.message << '\n';
}
```

`FabotError` fields:

| Field | Type | Meaning |
|-------|------|---------|
| `code` | `std::uint32_t` | The 32-bit diagnostic code |
| `message` | `std::string` | The rendered report. The failure reason and advice are in [Error Handling](../usage/diagnostics/errors.md) |
| `category` | `ErrorCategory` | Client-side classification, **not carried on the wire** |

The ten `ErrorCategory` values are described in the error section of [Commands and Long-Running Operations](../usage/basics/commands-operations.md).

## Looking up text

Short sentences come from `format_error` on `fabot::Catalogs::load()`. The full report is `fabot::format_diagnostic`. See [Text Catalogs](./catalogs.md). These three options still work:

| Approach | When |
|----------|------|
| Look the code up in the [Python diagnostic code reference](../../python/reference/error-codes.md) | During development; both SDKs share one table |
| Run `fabot doctor` or read logs on the robot host | On site; the robot system renders codes to text |
| Maintain your own code→text table | When your application must display readable errors |

On the application side, log `code` verbatim — it is the stable identifier — and treat `message` as auxiliary, since server text can change between versions.

## Handling by category

| category | Guidance |
|----------|----------|
| `Timeout` / `TransportError` / `Unavailable` | Retryable; back off and reconnect |
| `ResourceConflict` | Wait for the holder to release, or queue instead |
| `InvalidArgument` | Do not retry; fix the arguments |
| `NotFound` / `Unauthorized` | Do not retry; fix configuration or permissions |
| `ProtocolIncompatible` | Version mismatch; align both sides |
| `Canceled` | Canceled by the caller; not a fault |
| `Internal` | Capture the full code and context, report to support |

`0x010E0005` identifies an unsupported operation. The code alone cannot identify the arm model. For [arm enable](./arm.md#get_enable) queries and changes, the remote condition `rokae_arm_enable_unsupported` identifies a Rokae driver restriction. Retrying will not help.

## See Also

- [Error Handling](../usage/diagnostics/errors.md): the full error model and retry patterns
- [Python Diagnostic Codes](../../python/reference/error-codes.md): the code table and text
- [Commands and Long-Running Operations](../usage/basics/commands-operations.md): `Result` and the sync-layer difference
