---
title: 坐标系与变换
status: draft
owner: fabot-core
updated: 2026-12-16
---

# 坐标系与变换

坐标树的查询、写入与合并。C++ 与 Python 的方法名已经对齐，差别在返回值类型和 `EdgeRecord`。

> 本页与 [Python 文档同名页](../../../python/usage/data/frames.md) 逐路径对应，内容是 C++ SDK 的写法。

## 查询

```cpp
auto r = robot.frames().lookup("left_tcp", "base_link", 0);
if (r) {
    const auto& t = r.value;
    // t.translation / t.rotation / t.stamp_ns
} else {
    std::cerr << r.status.detail << '\n';
}
```

`stamp_ns = 0` 取最新样本；带戳查询在同机解历史环、跨机走服务。

## 写入与作用域

```cpp
fabot::tf::EdgeRecord edge;
edge.parent = "base_link";
edge.child = "calib_plate";
edge.kind = fabot::tf::Kind::Static;
edge.publisher = "my_app";
edge.history.push_back({0, 0.5, 0.0, 0.3, 0.0, 0.0, 0.0, 1.0});

robot.frames().set_frame(edge);                 // persist 默认 false，本地覆盖
robot.frames().set_frame(edge, true);           // 持久写入；也可走 robot.services().tf()

{
    auto scoped = robot.frames().scoped_frame(edge);   // 作用域内覆盖
}
```

`Sample` 的字段顺序固定为 `stamp_ns, tx, ty, tz, qx, qy, qz, qw`。

## 合并图

```cpp
const auto graph = robot.frames().merged();       // 共享/远端树 + 本地边
for (const auto& name : graph.frames()) { /* … */ }
```

## 与 Python 的差异

方法都在。C++ 返回 `fabot::tf::Result` / `Status`，写入参数是 `EdgeRecord`。

| 能力 | C++ |
|------|-----|
| 整树最新样本 | `tree()`，同 `merged(true)` |
| 帧名列表 | `list_frames()` |
| 等待变换 | `wait_for_transform(target, source, timeout, stamp_ns = 0)` |
| 工具边 | `set_tool(side, record, persist = false)` |
| 默认末端 | `set_default_tool(side, tool, persist = true)`，空 `tool` 是法兰 |

持久化写入也可走 `robot.services().tf()`，见 [TF 服务](../../reference/services/tf.md)。客户端 `FrameSystem` 仍是本页主体。

## 失败码

TF 查询失败用 `fabot::tf` 命名空间的码，与诊断码体系分开：`kFrameNotFound` / `kFrameDisconnected` / `kFrameExtrapolation` / `kFrameMismatch` / `kFrameCycleDetected` / `kFrameAuthorityDenied` / `kFrameInvalidQuaternion` / `kFrameClockDomainMismatch` / `kFrameLookupTimeout`。

## 相关

- [坐标系](../../reference/frames.md)：`FrameSystem` 与 TF 类型完整参考
- [坐标系示例](../../examples/frames.md)：可运行片段
- [时间基准与坐标系约定](../basics/conventions.md)

## 相关

- [坐标系](../../reference/frames.md)
- [坐标系示例](../../examples/frames.md)
- [时间基准与坐标系约定](../basics/conventions.md)
