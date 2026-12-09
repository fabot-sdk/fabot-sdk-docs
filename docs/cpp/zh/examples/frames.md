---
title: 坐标系示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 坐标系示例

查询与写入坐标变换，入口是 `robot.frames()`。C++ 没有 `wait_for_transform` / `list_frames` / `tree`，替代写法见下。

> 本页与 [Python 示例](../../python/reference/frames.md) 逐项对应。接口全表见 [坐标系示例](../reference/frames.md)。

## 查询一条变换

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

`stamp_ns = 0` 取每条边的最新样本，不做插值。

## 列出全部帧名

```cpp
const auto graph = robot.frames().merged();
for (const auto& name : graph.frames()) {
    std::cout << name << '\n';
}
```

C++ 没有 `list_frames()`，用 `merged().frames()` 代替。

## 写入一条临时边

```cpp
fabot::tf::EdgeRecord edge;
edge.parent = "base_link";
edge.child = "calib_plate";
edge.kind = fabot::tf::Kind::Static;
edge.publisher = "my_app";
edge.history.push_back({0, 0.5, 0.0, 0.3, 0.0, 0.0, 0.0, 1.0});
// Sample 字段顺序：stamp_ns, tx, ty, tz, qx, qy, qz, qw

auto status = robot.frames().set_frame(edge);
```

## 作用域内覆盖

```cpp
{
    auto scoped = robot.frames().scoped_frame(edge);
    // 这段里 lookup 看到的是覆盖后的边
}
// 出作用域自动恢复
```

## 等一个变换出现

C++ 没有 `wait_for_transform`，自己轮询：

```cpp
const auto deadline = std::chrono::steady_clock::now() + std::chrono::seconds{5};
while (std::chrono::steady_clock::now() < deadline) {
    if (robot.frames().can_transform("left_tcp", "base_link")) {
        break;
    }
    std::this_thread::sleep_for(std::chrono::milliseconds{100});
}
```

## 相关

- [坐标系](../reference/frames.md)：`FrameSystem` 与 TF 类型
- [时间基准与坐标系约定](../usage/basics/conventions.md)：单位与朝向
