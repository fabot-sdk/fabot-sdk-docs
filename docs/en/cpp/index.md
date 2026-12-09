---
title: C++ SDK Documentation
status: draft
owner: fabot-core
updated: 2026-12-09
---

# C++ SDK Documentation

The C++ SDK ships as `fabot-sdk-cpp_<version>_<arch>.zip` and integrates through `find_package(fabot_sdk)` plus `fabot_sdk::fabot_sdk`. Every page here has a path-identical counterpart in the [Python SDK documentation](../python/index.md); the Language dropdown in the top bar switches between them.

## Start here

| Page | Contents |
|------|----------|
| [Overview & Architecture](./getting-started/overview.md) | Where the SDK sits, capabilities / slots / proxies, the two API layers |
| [Requirements](./getting-started/requirements.md) | OS, architecture, compiler and network conditions |
| [Installing the C++ SDK](./getting-started/install.md) | Unpack the archive, run the installer, CMake integration, uninstall |
| [Your First C++ Program](./getting-started/quickstart.md) | CMake project, mock smoke test, connect and call a capability |

## Sections

| Page | Contents |
|------|----------|
| [Usage](./usage/index.md) | Connection, commands and operations, events and channels, status and faults, configuration, mock, migrating from Python |
| [Examples](./examples/index.md) | Complete C++ examples per capability |
| [API Reference](./reference/index.md) | The `fabot::Robot` facade, core types, the 16 capability modules, skills and platform services |
| [Troubleshooting](./troubleshooting.md) | Connection failures, `wait_ready`, Operation failures, e-stop recovery |
| [Changelog](./changelog.md) | User-visible C++ SDK changes per release |

## Relationship to the Python SDK

Both SDKs share one version line and a largely aligned interface. The C++-specific trade-offs — `Result` / `Future`, request objects for motion calls, the frames gaps, mock channels needing injection — are documented in [Migrating from Python](./usage/testing/migration.md).

Installing and configuring the software on the robot host belongs to neither SDK; see [Robot System](../robot-system/install.md).
