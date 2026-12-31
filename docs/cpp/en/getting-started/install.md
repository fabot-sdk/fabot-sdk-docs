---
title: Installing the C++ SDK
status: draft
description: Installing the fabot C++ SDK: unpack the fabot-sdk-cpp archive, run fabot_sdk_install.sh, then use find_package(fabot_sdk) and link fabot_sdk::fabot_sdk. Also covers uninstall and version checks.
owner: fabot-core
updated: 2026-12-31
---

# Installing the C++ SDK

The C++ SDK ships as a `fabot-sdk-cpp_<version>_<arch>.zip` archive. Installing it produces one self-contained prefix: headers, a single `libfabot_sdk.so`, and the CMake package config. Your project then consumes it with `find_package(fabot_sdk REQUIRED)`.

The C++ and Python SDKs share one version line and an aligned interface. Where they differ is documented in [Differences from Python](../usage/testing/migration.md).

## Requirements

| Item | Requirement |
|------|-------------|
| OS | Ubuntu 24.04 (development and validation baseline) |
| CPU architecture | amd64 or arm64; archives are published per architecture and the installer rejects a mismatch |
| Compiler standard | C++17 |
| CMake | ≥ 3.24 (the minimum declared by the bundled package config) |
| Runtime dependencies | System libraries only (libc / libstdc++ / libgcc and friends) — no zenoh, FlatBuffers or ROS to install separately |

The archive bundles those dependencies into `libfabot_sdk.so`: `DT_NEEDED` lists only system libraries, and even `Threads` is `find_dependency`-ed by the package config itself. The only thing you must do is point CMake at the prefix.

:::note Different distribution channel from the Python SDK
The C++ SDK is not part of the robot system package, and the `fabot sdk` command on the robot host manages the Python wheel only. Get `fabot-sdk-cpp_<version>_<arch>.zip` from the software delivery platform for the version you want — see "Getting the release" in [Installing & Upgrading the Robot System](../../robot-system/install.md).
:::

## Install

After unpacking, the archive root holds `include/`, `lib/`, `fabot_sdk_install.sh` and `fabot_sdk_uninstall.sh`. Run the installer:

```console
$ unzip fabot-sdk-cpp_1.2.0-alpha.5_amd64.zip -d fabot-sdk-cpp
$ cd fabot-sdk-cpp
$ sudo ./fabot_sdk_install.sh
```

The default prefix is `/usr/local`, which is already on CMake's default search path, so nothing else needs configuring. Installer options:

| Option | Effect |
|--------|--------|
| `--prefix DIR` | Install into `DIR` instead (must be absolute; `/` is rejected) |
| `--dry-run` | Print the planned `mkdir` / `install` lines without touching the filesystem |
| `-h` / `--help` | Print usage |

The script copies only the archive's `include/` and `lib/` trees, and records the full list in `lib/cmake/fabot_sdk/install_manifest.txt` — uninstalling deletes exactly that list. Installing under `/usr` or `/usr/local` also runs `ldconfig`; a custom prefix does not, because the library resolves its own runtime path through `RUNPATH` (`$ORIGIN`).

When the prefix is not writable the script tells you to re-run with `sudo`. If the prefix is writable (your home directory, say), run it directly.

On success it prints:

```console
consumer: find_package(fabot_sdk REQUIRED) and link fabot_sdk::fabot_sdk
```

## Use it from CMake

`CMakeLists.txt`:

```cmake
cmake_minimum_required(VERSION 3.24)
project(my_app LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(fabot_sdk REQUIRED)

add_executable(my_app main.cpp)
target_link_libraries(my_app PRIVATE fabot_sdk::fabot_sdk)
```

The imported target `fabot_sdk::fabot_sdk` already carries the include directory, the C++17 compile feature and `Threads::Threads`; you do not repeat any of them.

For a non-default prefix, point `CMAKE_PREFIX_PATH` at it:

```console
$ cmake -S . -B build -DCMAKE_PREFIX_PATH=/opt/fabot-sdk
$ cmake --build build
```

Headers live at a single include root, so use the plain form:

```cpp
#include <fabot/robot.hpp>
#include <fabot/robot_config.hpp>
```

## Verify the install

The smallest check is a mock program that never touches a robot:

```cpp
#include <fabot/robot.hpp>

#include <iostream>

int main()
{
    auto robot = fabot::Robot::mock();
    std::cout << "sdk version " << fabot::Robot::sdk_version() << '\n';
    std::cout << "voice adapter " << std::boolalpha
              << robot.has_adapter("voice") << '\n';
    robot.close();
    return 0;
}
```

If it compiles and prints the version, the headers, library and CMake package are all in place. `Robot::mock()` opens no transport, so no robot is needed.

`Robot::sdk_version()` reads `FABOT_SDK_VERSION` from the generated `<fabot/version.hpp>`; it shares its source with the Python `fabot.__version__` and `robot.sdk_version`, so all three report the product version (for example `1.2.0-alpha.5`).

## Library version and SONAME

The `libfabot_sdk.so` file name and SONAME follow the product version:

| Product version | File name | SONAME |
|-----------------|-----------|--------|
| `1.2.0-alpha.5` | `libfabot_sdk.so.1.2.0` | `libfabot_sdk.so.1` |
| `1.2.3` | `libfabot_sdk.so.1.2.3` | `libfabot_sdk.so.1` |

An upgrade inside the same MAJOR keeps the link-time SONAME, so swapping the library at runtime needs no rebuild. The full version string lives only in `<fabot/version.hpp>`; `ls lib/` cannot show the pre-release number.

## Uninstall

Use the uninstaller from the archive; it deletes by install manifest:

```console
$ sudo ./fabot_sdk_uninstall.sh                 # default prefix /usr/local
$ sudo ./fabot_sdk_uninstall.sh --prefix DIR    # same prefix you installed to
```

It removes only the files listed in `install_manifest.txt`, then prunes the subdirectories that became empty from the bottom up; the top-level `include/` and `lib/` are left alone. Without a manifest it refuses to run rather than guessing what it once installed. `--dry-run` previews the list.

## Next steps

- [Your First C++ Program](./quickstart.md): create the project, connect, call a capability
- [C++ API Reference](../index.md): the Robot facade, core types and every capability module
- [Differences from Python](../usage/testing/migration.md): where the two SDKs part ways
- [Version Compatibility](../../robot-system/compatibility.md): reading a version number and checking both sides
