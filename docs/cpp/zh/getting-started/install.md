---
title: 安装 C++ SDK
status: draft
description: 安装 fabot C++ SDK 发行包：解压 fabot-sdk-cpp 归档、运行 fabot_sdk_install.sh、在 CMake 工程里 find_package(fabot_sdk) 并链接 fabot_sdk::fabot_sdk，以及卸载与版本核对。
owner: fabot-core
updated: 2026-12-31
---

# 安装 C++ SDK

fabot 的 C++ SDK 以 `fabot-sdk-cpp_<版本>_<架构>.zip` 归档发布，安装后是一个自包含的前缀：头文件、一个 `libfabot_sdk.so`，以及 CMake 包配置。装好后在你的工程里用 `find_package(fabot_sdk REQUIRED)` 取用它。

C++ 与 Python 两套 SDK 同源同版本，接口面基本对齐，差异见 [与 Python 的差异](../usage/testing/migration.md)。

## 环境要求

| 项 | 要求 |
|----|------|
| 操作系统 | Ubuntu 24.04（开发与验证基线） |
| CPU 架构 | amd64 或 arm64；归档按架构分别发布，装错架构会在安装时被拒绝 |
| 编译器标准 | C++17 |
| CMake | ≥ 3.24（发行包内的包配置声明的最低版本） |
| 运行时依赖 | 只有系统库（libc / libstdc++ / libgcc 等），不需要另行安装 zenoh、FlatBuffers 或 ROS |

归档已经把这些依赖打包进 `libfabot_sdk.so`：`DT_NEEDED` 只有系统库，连 `Threads` 也由包配置自己 `find_dependency`。消费者唯一要做的是让 CMake 找到这个前缀。

:::note 与 Python SDK 的发布渠道不同
C++ SDK 不随机器人系统发行包分发，机器人主机上的 `fabot sdk` 命令只管理 Python wheel。要装 C++ SDK，请从软件交付平台按版本下载 `fabot-sdk-cpp_<版本>_<架构>.zip`，见 [机器人系统安装与升级](../../robot-system/install.md) 的「获取发行物」。
:::

## 安装

解压归档后，目录里有 `include/`、`lib/`、`fabot_sdk_install.sh` 与 `fabot_sdk_uninstall.sh`。执行安装脚本：

```console
$ unzip fabot-sdk-cpp_1.2.0-alpha.5_amd64.zip -d fabot-sdk-cpp
$ cd fabot-sdk-cpp
$ sudo ./fabot_sdk_install.sh
```

默认前缀是 `/usr/local`，它在 CMake 的默认搜索路径上，装完不需要再设任何变量。安装脚本的参数：

| 参数 | 作用 |
|------|------|
| `--prefix DIR` | 改装到 `DIR`（必须是绝对路径；`/` 会被拒绝） |
| `--dry-run` | 只打印将要执行的 `mkdir` / `install` 行，不改动文件系统 |
| `-h` / `--help` | 打印帮助 |

脚本只复制归档里的 `include/` 与 `lib/` 两个目录，并在 `lib/cmake/fabot_sdk/install_manifest.txt` 写下完整清单——卸载就是按这份清单删。装到 `/usr` 或 `/usr/local` 时会顺带执行 `ldconfig`；自定义前缀不执行，靠库的 `RUNPATH`（`$ORIGIN`）解析自身。

非 root 用户在前缀不可写时脚本会提示改用 `sudo`；如果前缀本身可写（例如自己的家目录），直接跑即可。

安装完成会打印：

```console
consumer: find_package(fabot_sdk REQUIRED) and link fabot_sdk::fabot_sdk
```

## 在 CMake 工程里使用

`CMakeLists.txt`：

```cmake
cmake_minimum_required(VERSION 3.24)
project(my_app LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(fabot_sdk REQUIRED)

add_executable(my_app main.cpp)
target_link_libraries(my_app PRIVATE fabot_sdk::fabot_sdk)
```

`fabot_sdk::fabot_sdk` 这个导入目标已经带上头文件目录、C++17 编译特性与 `Threads::Threads`，不需要你再写一遍。

装到了非默认前缀时，用 `CMAKE_PREFIX_PATH` 指过去：

```console
$ cmake -S . -B build -DCMAKE_PREFIX_PATH=/opt/fabot-sdk
$ cmake --build build
```

头文件按包含根平铺，直接写标准形式：

```cpp
#include <fabot/robot.hpp>
#include <fabot/robot_config.hpp>
```

## 校验安装

最小验证是一个不连机器人的 Mock 程序：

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

能编译、能打印版本就说明头文件、库与 CMake 包都装好了。`Robot::mock()` 不打开任何传输，因此这一步不需要机器人。

`Robot::sdk_version()` 读的是随包生成的 `<fabot/version.hpp>` 里的 `FABOT_SDK_VERSION`，与 Python 的 `fabot.__version__`、`robot.sdk_version` 同源，都等于产品版本（如 `1.2.0-alpha.5`）。

## 库版本与 SONAME

`libfabot_sdk.so` 的文件名与 SONAME 跟着产品版本走：

| 产品版本 | 文件名 | SONAME |
|----------|--------|--------|
| `1.2.0-alpha.5` | `libfabot_sdk.so.1.2.0` | `libfabot_sdk.so.1` |
| `1.2.3` | `libfabot_sdk.so.1.2.3` | `libfabot_sdk.so.1` |

也就是说，同一个 MAJOR 内的升级不会改变链接期依赖的 SONAME，运行时换库不需要重新编译。完整的版本字符串只放在 `<fabot/version.hpp>` 里，`ls lib/` 看不出预发布序号。

## 卸载

用归档里的卸载脚本，按安装清单删除：

```console
$ sudo ./fabot_sdk_uninstall.sh                 # 默认前缀 /usr/local
$ sudo ./fabot_sdk_uninstall.sh --prefix DIR    # 与安装时一致
```

卸载器只删 `install_manifest.txt` 里列出的文件，然后自底向上清掉变空的子目录；顶层的 `include/` 与 `lib/` 不会被删除。没有清单时它拒绝执行，不会去猜哪些文件是自己装的。`--dry-run` 可以预览要删的列表。

## 下一步

- [第一个 C++ 程序](./quickstart.md)：建工程、连机器人、调一个能力
- [C++ API 参考](../index.md)：Robot 门面、核心类型与各能力模块
- [与 Python 的差异](../usage/testing/migration.md)：两套 SDK 在哪里不一样
- [版本配套](../../robot-system/compatibility.md)：版本号读法与两端版本核对
