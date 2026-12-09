---
title: 环境要求
status: draft
description: C++ SDK 的环境要求：操作系统、CPU 架构、编译器标准、CMake 版本、运行时依赖与网络条件。
owner: fabot-core
updated: 2026-12-09
---

# 环境要求

> 本页与 [Python 环境要求](../../python/getting-started/requirements.md) 逐路径对应，内容是 C++ SDK 的写法。

C++ SDK 是自包含的客户端库，嵌入你的应用进程，**不依赖 ROS**。归档里已打包 zenoh 与 FlatBuffers，运行时只需要系统库。

## 软件环境

| 项 | 要求 |
|----|------|
| 操作系统 | Ubuntu 24.04（开发与验证基线） |
| CPU 架构 | amd64 或 arm64；归档按架构发布，装错架构安装时会被拒绝 |
| 编译器标准 | C++17 |
| CMake | ≥ 3.24（发行包内包配置声明的最低版本） |
| 运行时依赖 | 只需系统库（libc / libstdc++ / libgcc 等） |

`libfabot_sdk.so` 的 `DT_NEEDED` 只有系统库，`Threads` 也由包配置 `find_dependency` 自己处理，不需要你另外装 zenoh、FlatBuffers 或 ROS。

:::note 其他 Linux 发行版
其他发行版上可能也能工作，但只有 Ubuntu 24.04 是验证过的基线。生产环境请按基线配置，或先自行完整验证。
:::

## 网络要求

- 网络可达机器人控制面端口（zenohd，**默认 TCP 7557**），防火墙需放行；
- 控制类调用对时延不敏感，但相机、关节等高频道建议走有线或稳定局域网。

```cpp
auto future = fabot::Robot::connect("192.168.1.10", 7557);
```

## 离线开发

没有真实机器人时不需要网络：`fabot::Robot::mock()` 不打开传输，见 [Mock](../usage/testing/mock.md)。

## 相关

- [安装 C++ SDK](./install.md)：解压归档与 CMake 集成
- [版本配套](../../robot-system/compatibility.md)：版本号读法与两端核对
- [第一个 C++ 程序](./quickstart.md)
