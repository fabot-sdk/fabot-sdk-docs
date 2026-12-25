---
title: Python SDK Documentation
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Python SDK Documentation

The Python SDK ships as the `fabot-sdk` wheel with import name `fabot`. Every page here has a path-identical counterpart in the [C++ SDK documentation](../cpp/index.md); the Language dropdown in the top bar switches between them.

## Start here

| Page | Contents |
|------|----------|
| [Overview & Architecture](./getting-started/overview.md) | Where the SDK sits, capabilities / slots / proxies, the two API layers |
| [Requirements](./getting-started/requirements.md) | OS, architecture, Python version and network conditions |
| [Installing the Python SDK](./getting-started/install.md) | Wheel install, dependencies, verification |
| [Your First Program](./getting-started/quickstart.md) | Three stages: connect, probe slots, call capabilities |

## Sections

| Page | Contents |
|------|----------|
| [Usage](./usage/index.md) | Connection, commands and operations, events and channels, status and faults, configuration, mock, version migration |
| [Examples](./examples/index.md) | Complete Python examples per capability |
| [API Reference](./reference/index.md) | Robot entry, diagnostic codes, catalogs, the 15 capability modules, skills and platform services |
| [Troubleshooting](./troubleshooting.md) | Connection failures, `wait_ready`, Operation failures, e-stop recovery |
| [Changelog](./changelog.md) | User-visible SDK changes per release |

## Relationship to the C++ SDK

Both SDKs share one version line. Where C++ diverges from Python — `Result` / `Future`, motion call shape, the frames gaps, mock channels — see [C++ Docs · Migrating from Python](../cpp/usage/testing/migration.md).

Installing and configuring the software on the robot host belongs to neither SDK; see [Robot System](../robot-system/install.md).
