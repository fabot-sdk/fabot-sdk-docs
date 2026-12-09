---
title: 时间基准与坐标系约定
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 时间基准与坐标系约定

单位、位姿、朝向、时间戳与关节顺序。这些约定与 Python 完全相同，两套 SDK 共用同一套数据。

> 本页与 [Python 文档同名页](../../../python/usage/basics/conventions.md) 逐路径对应，内容是 C++ SDK 的写法。

## 单位

| 量 | 单位 |
|----|------|
| 长度 | 米 |
| 角度 | 弧度 |
| 关节角 | 弧度 |
| 时间戳 | 纳秒（`stamp_ns`） |
| 时长 / 超时 | 毫秒（C++ 用 `std::chrono::milliseconds`） |

C++ 侧 Duration 一律用 `std::chrono::milliseconds`，不要传裸整数——类型不会隐式转换。

## 位姿

`Pose3d` 的字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| `x` / `y` / `z` | `double` | 位置，米 |
| `qx` / `qy` / `qz` / `qw` | `double` | 四元数，`qw` 默认 1 |
| `frame_id` | `std::string` | 参考系；空串表示槽位缺省基准 |
| `stamp_ns` | `std::uint64_t` | 时间戳；0 表示最新 |

`Pose2d`（底盘）用 `x` / `y` / `theta`。

## 朝向约定

坐标系朝向与四元数约定与 Python 一致，见 [时间基准与坐标系约定](../../../python/usage/basics/conventions.md) 的「坐标系朝向」一节。C++ 侧没有单独的 `Transform3d` 代数函数集，变换运算走 `fabot::tf::Transform` 的成员方法（`compose` / `inverse` / `interpolate`）。

## 时间戳与时基

- `stamp_ns = 0`：取最新样本，不做时间插值；
- 非零时间戳：同机读本地区域时解历史环；跨机必须是机器人 `robot_monotonic` 时基上的值；
- 越界会以 `fabot::tf::kFrameExtrapolation` 返回。

## 关节顺序

关节数组的顺序与数量由能力与机型决定，不要假设固定长度。读一次 `get_joint()` 取 `positions.size()` 作为维度来源。

## 相关

- [坐标系与变换](../data/frames.md)：C++ 的 `FrameSystem`
- [坐标系](../../reference/frames.md)：TF 类型参考
- [Python 同名页](../../../python/usage/basics/conventions.md)：完整概念说明
