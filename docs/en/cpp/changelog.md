---
title: Changelog
status: draft
owner: fabot-core
updated: 2026-12-09
---

# Changelog

User-visible C++ SDK changes, newest first. C++ shares one version line with Python, so the substance of each release is the same; this page lists only what is visible on the C++ side. For the complete SDK changelog, see the [Python changelog](../python/changelog.md).

## 1.2.0-dev.16

Development build

### Added

- The C++ SDK gains its own documentation track, path-symmetric with the Python track.
- The reference area is filled out with 16 capability module pages, diagnostic codes, a text-catalog explainer, and skills and platform-service pages.
- The examples area adds 21 capability-organised C++ examples.
- Overview, requirements, connection, commands and operations, status and faults, frames, configuration, mock and migration pages now have C++ versions.

### Changed

- Motion Operations take a single request object (`move_joint(JointMove)` and friends) rather than expanded positional arguments.
- Sync-layer failures throw `std::runtime_error`; the diagnostic code is available through the transport layer's `Result`.

### Compatibility

- This is a development build with no cross-version behaviour guarantees.
- Requires C++17 and CMake ≥ 3.24; archives ship separately for amd64 and arm64.

## Version compatibility

The C++ SDK, the Python SDK and the robot system share one product version number. Matched versions are the combination we test; validate thoroughly yourself when mixing. See [Version Compatibility](../robot-system/compatibility.md) for reading version numbers and checking both sides.
