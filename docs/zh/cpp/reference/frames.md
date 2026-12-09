---
title: 坐标系
status: draft
description: C++ SDK 的 FrameSystem：lookup、lookup_full、can_transform、set_frame、scoped_frame、local 与 merged，TfRemote 的同机共享内存与跨机查询切换，以及与 Python 的接口缺口。
owner: fabot-core
updated: 2026-12-09
---

# 坐标系

`robot.frames()` 返回 `fabot::client::FrameSystem&`，是 C++ SDK 的坐标变换接口。传输由它自己选：机器人跑在本机时直接读共享内存区，跨机时走 `fabot_tf` 服务，调用方不需要判断。

头文件：`fabot_client_cpp/frames.hpp`（TF 类型在 `tf_runtime.hpp`）。

## 提醒：接口比 Python 少

Python 的 `FrameSystem` 有 `wait_for_transform`、`list_frames`、`tree`，C++ 目前**没有**。对应写法：

| 你想做 | Python | C++ |
|--------|--------|-----|
| 取整棵树 | `frames.tree()` | `frames().merged()` |
| 列出所有帧名 | `frames.list_frames()` | `frames().merged().frames()` |
| 等某个变换出现 | `frames.wait_for_transform(...)` | 自己轮询 `lookup`（见下） |

完整对照见 [与 Python 的差异](../usage/testing/migration.md)。

## API 总览

| 名字 | 类型 | 说明 |
|------|------|------|
| `lookup(target, source, stamp_ns)` | Command | 查一条变换；`stamp_ns = 0` 只取每条边的最新样本 |
| `lookup_full(target, target_stamp, source, source_stamp, fixed)` | Command | 两端各带时间戳的查询 |
| `can_transform(target, source, stamp_ns)` | Command | 是否存在可用变换 |
| `set_frame(record)` | Command | 先经 publisher 发布，再写入本地图 |
| `scoped_frame(record)` | RAII | 作用域内的临时覆盖，析构时恢复 |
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

auto status = robot.frames().set_frame(record);
if (!status) {
    std::cerr << status.detail << '\n';
}
```

`set_frame` 先经 `Publisher` 发布（同机写共享区、跨机经 `fabot_tf.set_frame`），再写入本地图。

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

C++ 没有 `wait_for_transform`，用轮询实现：

```cpp
bool wait_for(fabot::client::FrameSystem& frames,
              std::string_view target, std::string_view source,
              std::chrono::milliseconds budget)
{
    const auto deadline = std::chrono::steady_clock::now() + budget;
    while (std::chrono::steady_clock::now() < deadline) {
        if (frames.can_transform(target, source)) {
            return true;
        }
        std::this_thread::sleep_for(std::chrono::milliseconds{50});
    }
    return false;
}
```

跨机时每次 `can_transform` 都是一次往返，轮询间隔别设太小。

## 相关

- [与 Python 的差异](../usage/testing/migration.md)：坐标系接口的完整对照
- [Robot 门面](./robot.md)：`frames()` 的获取方式
- [坐标系与变换](../../python/usage/data/frames.md)：概念说明（Python 侧表述，两套 SDK 共用同一套数据）
