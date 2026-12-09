---
title: 相机 Camera
status: draft
description: C++ 相机接口：会话开关、抓帧、标定、成像控制与 12 路数据通道。
owner: fabot-core
updated: 2026-12-09
---

# 相机 Camera

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/camera.md) 结构对应。

相机是槽位最多的能力：`head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera`，每个都是独立实例。

| 项 | 值 |
|----|-----|
| 槽位访问器 | `robot.head_camera()` / `robot.chest_camera()` / `robot.waist_camera()` / `robot.left_wrist_camera()` / `robot.right_wrist_camera()` |
| 头文件 | `<fabot/capabilities/camera/camera_proxy.hpp>` |

相机没有运动 Operation，只有命令与 12 路通道。公共成员见 [参考总览](./index.md)。

## 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_info` | Command | 1000 ms | 设备信息 `DeviceInfo` |
| `get_state` | Command | 1000 ms | 会话状态 `SessionState` |
| `open` | Command | 5000 ms | 按给定 profile 打开会话 |
| `close` | Command | 3000 ms | 关闭会话 |
| `capture` | Command | 10000 ms | 抓取一帧 `FrameSet` |
| `get_calibration` | Command | 1000 ms | 标定参数 `CameraCalibration` |
| `get_imaging` | Command | 1000 ms | 成像控制状态 `ImagingState` |
| `set_imaging` | Command | 2000 ms | 设置彩色 / 深度 / 自动曝光策略 |
| `perf_frame_shm` | Command | 1000 ms | 用合成帧测共享内存分帧时延 |
| `get_intrinsics` | Command | 1000 ms | `get_calibration` 的别名 |
| `frameset` | Channel | — | 帧集，`FrameSet` |
| `color` | Channel | — | 彩色图 |
| `depth` | Channel | — | 深度图 |
| `registered_depth` | Channel | — | 对齐后的深度图 |
| `infrared` | Channel | — | 红外图 |
| `infrared_left` | Channel | — | 左红外 |
| `infrared_right` | Channel | — | 右红外 |
| `confidence` | Channel | — | 置信度图 |
| `points` | Channel | — | 点云 |
| `imu` | Channel | — | IMU 采样 |
| `rtsp` | Channel | — | RTSP 流 |
| `webrtc` | Channel | — | WebRTC 流 |

Channel 类：`FramesetChannel`、`ColorChannel`、`DepthChannel`、`RegisteredDepthChannel`、`InfraredChannel`、`InfraredLeftChannel`、`InfraredRightChannel`、`ConfidenceChannel`、`PointsChannel`、`ImuChannel`、`RtspChannel`、`WebrtcChannel`。

## 打开会话

```cpp
robot.head_camera().open(profiles);          // profiles 为 StreamProfile 列表
```

`open` 的完整签名还接受几个开关：`enable_stream_sync`（默认 true）、`registration_mode`（默认 `NONE`）、`enable_imu`（默认 false），最后一个参数才是超时。全部参数都有默认值，只传 profile 列表即可。

关闭用 `close()`；离开业务前记得关，释放设备。

## 抓一帧

```cpp
const auto frame = robot.head_camera().capture(streams);
```

`capture` 的参数依次是：要抓的流列表、`wait_for_fresh`（默认 true）、`max_age_ms`（默认 500）、`timeout_ms`（默认 8000）、`transport_hint`（默认 `AUTO`）、`client_boot_id`（默认空），最后是命令超时（默认 10000 ms）。

返回值是 `FrameSet`，可按流读取对应图像。要求「必须是新帧」时保持 `wait_for_fresh = true`，否则可能拿到缓冲区里的旧帧。

## 成像控制

```cpp
const auto state = robot.head_camera().set_imaging(color_control, depth_control);
```

`set_imaging` 接受彩色控制、深度控制与自动曝光策略三组参数，返回应用后的 `ImagingState`。先把 `get_imaging()` 读出来改，比从零构造安全——未显式设置的字段会回到默认值。

## 12 路通道

通道的 QoS 默认 `Latest`：相机帧是高频数据，慢消费者丢旧帧是预期行为。

```cpp
auto channel = robot.head_camera().color();
auto sub = channel.on_frame([&](./fabot::camera::ColorChannelEvent event) {
    if (auto* frame = std::get_if<fabot::camera::ColorChannelFrame>(&event)) {
        // frame->payload 是图像
    }
});
```

`frameset` 通道一次给出同一时刻的多路图像，适合要做对齐处理的场景；单路通道适合只关心一种图像时用，省带宽。

:::note 同机开发优先用共享内存
`perf_frame_shm()` 可以量化共享内存路径的时延。同机时帧走共享内存，跨机走网络，两者量级差很大——先在同机把 `perf_frame_shm` 跑一遍，再看跨机表现。
:::

## 相关

- [事件与数据通道](../../python/usage/data/events-channels.md)：通道语义的概念说明
- [核心类型](../usage/basics/commands-operations.md)：Channel 订阅生命周期与 QoS
- [与 Python 的差异](../usage/testing/migration.md)：`get_intrinsics` 是 `get_calibration` 的别名

## 相关

- [C++ API 参考总览](./index.md)
