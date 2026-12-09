---
title: Requirements
status: draft
description: The C++ SDK requirements: OS, CPU architecture, compiler standard, CMake version, runtime dependencies and network conditions.
owner: fabot-core
updated: 2026-12-09
---

# Requirements

> This page pairs path-for-path with the [Python requirements page](../../python/getting-started/requirements.md); the content here covers the C++ SDK.

The C++ SDK is a self-contained client library that embeds in your application process and **does not depend on ROS**. The archive bundles zenoh and FlatBuffers, so only system libraries are needed at runtime.

## Software

| Item | Requirement |
|------|-------------|
| OS | Ubuntu 24.04 (development and validation baseline) |
| CPU architecture | amd64 or arm64; archives ship per architecture and the installer rejects a mismatch |
| Compiler standard | C++17 |
| CMake | ≥ 3.24 (the minimum declared by the bundled package config) |
| Runtime dependencies | System libraries only (libc / libstdc++ / libgcc and friends) |

`libfabot_sdk.so` has only system libraries in `DT_NEEDED`, and `Threads` is `find_dependency`-ed by the package config itself — you do not install zenoh, FlatBuffers or ROS separately.

:::note Other Linux distributions
It may work elsewhere, but only Ubuntu 24.04 is a validated baseline. Configure production to the baseline, or validate fully yourself first.
:::

## Network

- The robot control-plane port must be reachable (zenohd, **TCP 7557 by default**), with the firewall open;
- Control-plane calls are not latency sensitive, but high-frequency streams (camera, joints) want wired or a stable LAN.

```cpp
auto future = fabot::Robot::connect("192.168.1.10", 7557);
```

## Offline development

No network is needed without a real robot: `fabot::Robot::mock()` opens no transport — see [Mock](../usage/testing/mock.md).

## See also

- [Installing the C++ SDK](./install.md): unpacking the archive and CMake integration
- [Version Compatibility](../../robot-system/compatibility.md): reading versions and checking both sides
- [Your First C++ Program](./quickstart.md)
