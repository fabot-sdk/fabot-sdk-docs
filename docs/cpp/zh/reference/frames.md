---
title: 坐标系
status: draft
description: C++ SDK 的 FrameSystem：查询、等待、列出与写入坐标树，含 set_tool / set_default_tool，以及与 Python 在类型上的差别。
owner: fabot-core
updated: 2026-12-16
---

# 坐标系

`robot.frames()` 返回 `fabot::client::FrameSystem&`，是 C++ SDK 的坐标变换接口。传输由它自己选：机器人跑在本机时直接读共享内存区，跨机时走 `fabot_tf` 服务，调用方不需要判断。

头文件：`fabot_client_cpp/frames.hpp`（TF 类型在 `tf_runtime.hpp`）。

## 与 Python 的类型差别

方法名已经对齐。返回值仍是 `fabot::tf::Result` / `fabot::tf::Status`，写入用 `fabot::tf::EdgeRecord`，不是 Python 的 `(parent, child, transform)`。

| 方法 | 签名要点 |
|------|----------|
| `lookup(target, source, stamp_ns = 0)` | `Result<Transform3d>` |
| `lookup_full(target, target_stamp, source, source_stamp, fixed)` | `Result<Transform3d>` |
| `can_transform(target, source, stamp_ns = 0)` | `bool` |
| `wait_for_transform(target, source, timeout = 1s, stamp_ns = 0)` | `Result<Transform3d>`。同机重试「找不到」和「查询超时」；其余错误立即返回。跨机把时限交给一次查询 |
| `list_frames()` | `std::vector<std::string>` |
| `to_mermaid()` | `std::string`，Mermaid `graph TD` |
| `tree()` | `TransformBuffer`，等于 `merged(true)`，只要每条边的最新样本 |
| `transform(pose, target)` | `Result<Transform3d>`，只接受 `Transform3d` |
| `transform_pose(pose, target, end_frame = {}, current_end_frame = {}, stamp_ns = 0)` | `Result<Transform3d>` |
| `transform_points(points, target, source, stamp_ns = 0)` | `Result<std::vector<Vec3>>` |
| `deproject_pixel(u, v, depth_m, intrinsics, target = {}, source = {}, stamp_ns = 0)` | `Result<Vec3>`。`intrinsics` 是 `PinholeIntrinsics`；给了 `target` 就必须给 `source` |
| `project_depth_to_frame(...)` | 静态函数，`Result<Vec3>` |

`merged()` 仍然可用：不带参数时解码历史环，`merged(true)` 与 `tree()` 一样只取最新样本。类型对照见 [与 Python 的差异](../usage/testing/migration.md)。

## API 总览

| 名字 | 类型 | 说明 |
|------|------|------|
| `lookup(target, source, stamp_ns)` | Command | 查一条变换；`stamp_ns = 0` 只取每条边的最新样本 |
| `lookup_full(target, target_stamp, source, source_stamp, fixed)` | Command | 两端各带时间戳的查询 |
| `can_transform(target, source, stamp_ns)` | Command | 是否存在可用变换 |
| `set_frame(record, persist = false)` | Command | `persist` 为假时经 publisher 再写入本地图；为真时走持久化写入 |
| `set_tool(side, record, persist = false)` | Command | `side` 为 `"left"` / `"right"`。先按标定权限写边，再登记该侧工具 |
| `set_default_tool(side, tool, persist = true)` | Command | 不写边。空 `tool` 表示法兰。必须已连接机器人 |
| `apply_calibration(record, persist = false)` | Command | 把 `authority` 设为 `UserCalibrated` 后调用 `set_frame` |
| `scoped_frame(record)` | RAII | 作用域内的临时覆盖，析构时恢复，不持久化 |
| `local()` | — | 本地图（`TransformBuffer`，即 `fabot::tf::FrameGraph`） |
| `merged(latest_only)` | — | 共享/远端图叠加本地边后的合并图 |

返回值是 `fabot::tf::Result<T>`，不是 `fabot::client::Result`：

```cpp
struct Status
{
    std::uint32_t code{0};
    std::string detail;
    explicit operator bool() const noexcept;   // code == 0 时为 true
};

template <typename T>
struct Result
{
    Status status;
    T value{};
    explicit operator bool() const noexcept;
};
```

## 查询变换

```cpp
auto result = robot.frames().lookup("left_tcp", "base_link", 0);
if (result) {
    const auto& t = result.value;
    std::cout << t.translation.x << ' ' << t.translation.y << ' '
              << t.translation.z << '\n';
} else {
    std::cerr << "lookup failed: " << result.status.detail << '\n';
}
```

`stamp_ns = 0` 表示取每条边的最新样本，不做时间插值。带非零时间戳时：

- 同机读本地区域时按历史环解码；
- 跨机时必须是机器人 `robot_monotonic` 时基上的值，查询会发到服务端由它解历史环。

## 帧对象

`Transform`（别名 `Transform3d`）：

| 字段 | 类型 | 说明 |
|------|------|------|
| `target_frame` / `source_frame` | `std::string` | 目标帧与源帧 |
| `translation` | `Vec3` | 平移，米 |
| `rotation` | `Quat` | 四元数，`w` 默认 1 |
| `stamp_ns` | `std::uint64_t` | 时间戳 |

方法：`identity(frame, stamp_ns)`、`validate()`、`compose(other)`、`inverse()`、`interpolate(other, alpha)`。

`TransformBuffer` 就是 `fabot::tf::FrameGraph`，常用查询：

| 方法 | 说明 |
|------|------|
| `frames()` | 全部帧名（`std::vector<std::string>`） |
| `known(frame)` | 某个帧是否存在 |
| `edge(child)` | 取某条边 |
| `lookup(target, source, stamp_ns)` | 在图上查询 |
| `left_tcp()` / `right_tcp()` | 左右侧当前工具帧 |
| `clock_domain()` / `boot_id()` | 时钟域与启动 id |

## 写入帧

```cpp
fabot::tf::EdgeRecord record;
record.parent = "base_link";
record.child  = "my_tool";
record.kind   = fabot::tf::Kind::Static;
record.publisher = "my_app";
record.history.push_back({0, 0.1, 0.0, 0.2, 0.0, 0.0, 0.0, 1.0});
// history 的 Sample 字段顺序：stamp_ns, tx, ty, tz, qx, qy, qz, qw

auto status = robot.frames().set_frame(record);          // persist 默认 false，只覆盖本地
if (!status) {
    std::cerr << status.detail << '\n';
}
robot.frames().set_frame(record, /*persist=*/true);     // 写入机器人上的坐标树
```

`persist == false` 时，若安装了 `Publisher` 就先发布，再写入本地图。`persist == true` 走持久化写入；没有已连接机器人时返回「frame persistence requires a connected Robot」。持久化写入也可直接走 `robot.services().tf()`，见 [TF 服务](./services/tf.md)。客户端 `FrameSystem` 仍是本页主体。

```cpp
fabot::tf::EdgeRecord tool;
tool.parent = "right_eef";
tool.child = "right_tcp";
tool.kind = fabot::tf::Kind::Static;
tool.history.push_back({0, 0.0, 0.0, 0.18, 0.0, 0.0, 0.0, 1.0});
robot.frames().set_tool("right", tool);                 // 写边并登记右侧 TCP
robot.frames().set_default_tool("right", "right_tcp");  // 只指定机械臂跟踪的末端
robot.frames().set_default_tool("right", "");           // 空串表示法兰
```

临时覆盖用 `scoped_frame`，离开作用域自动恢复：

```cpp
{
    auto scoped = robot.frames().scoped_frame(record);
    // 这段里 lookup 看到的是覆盖后的边
}
// 出作用域后恢复
```

## 合并图

`merged()` 把共享/远端树与本地边叠加：

```cpp
auto graph = robot.frames().merged();
for (const auto& name : graph.frames()) {
    std::cout << name << '\n';
}
```

`merged(true)` 只要每条边的最新样本，省掉历史解码。

:::note 跨机查询是逐次往返
跨机时每次 `lookup` 是一跳 LAN RPC，`merged()` 拉一次整树。批量场景先取一次变换在本地复用，不要逐点查询。
:::

## 矩阵与位姿双向转换

`<fabot/frames.hpp>` 提供与 Python `fabot.frames.matrix_to_pose` / `pose_to_matrix` 一致的本地转换函数（不需连接机器人），也可直接通过 `fabot::FrameSystem::matrix_to_pose` / `pose_to_matrix` 或 `robot.frames()` 调用：

```cpp
#include <fabot/frames.hpp>
#include <iostream>

const auto pose = fabot::frames::matrix_to_pose({
    {1, 0, 0, 1.5}, {0, 1, 0, -2.0}, {0, 0, 1, 0.5}, {0, 0, 0, 1}});
if (!pose) {
    std::cerr << std::hex << pose.status.code << ' ' << pose.status.detail << '\n';
} else {
    const auto& [translation, rotation] = pose.value; // Vec3 + Quat (x, y, z, w)
    const auto matrix = fabot::frames::pose_to_matrix(translation, rotation);
    // matrix.value 为 fabot::frames::Matrix4 (4x4 行主序)
}
```

- 矩阵按行传入，支持嵌套 `std::array`、`std::vector` 和原生数组；3×3 旋转矩阵平移为零，4×4 齐次矩阵平移取自最后一列，底行须为 `[0, 0, 0, 1]` 且旋转块正交（行列式为 `+1`）。
- `pose_to_matrix` 会归一化四元数并返回 `fabot::tf::Result<fabot::frames::Matrix4>`；`matrix_to_pose` 返回 `fabot::tf::Result<fabot::frames::Pose>`。使用前请检查 `Result` 是否成功。

## 失败码

TF 查询的失败码在 `fabot::tf` 命名空间下，与诊断码体系分开：

| 常量 | 含义 |
|------|------|
| `kFrameNotFound` | 帧不存在 |
| `kFrameDisconnected` | 两帧不连通 |
| `kFrameExtrapolation` | 时间戳越界 |
| `kFrameMismatch` | 帧不匹配 |
| `kFrameCycleDetected` | 图中有环 |
| `kFrameAuthorityDenied` | 权威级别不足 |
| `kFrameInvalidQuaternion` | 四元数非法 |
| `kFrameClockDomainMismatch` | 时钟域不一致 |
| `kFrameLookupTimeout` | 查询超时 |

## 等待变换出现

```cpp
auto ready = robot.frames().wait_for_transform(
    "left_tcp", "base_link", std::chrono::seconds{1});
if (!ready) {
    std::cerr << ready.status.detail << '\n';
}
```

同机时，帧名还没出现（`kFrameNotFound`）或这一次查询超时（`kFrameLookupTimeout`）会在时限内重试；其余错误立即返回。跨机时把整段时限交给一次查询。列出名字用 `list_frames()`，整棵最新树用 `tree()`。

## 相关

- [与 Python 的差异](../usage/testing/migration.md)：坐标系接口的完整对照
- [Robot 门面](./robot.md)：`frames()` 的获取方式
- [坐标系与变换](../../python/usage/data/frames.md)：概念说明（Python 侧表述，两套 SDK 共用同一套数据）
