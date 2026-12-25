---
title: 相机示例
status: draft
owner: fabot-core
updated: 2026-12-17
---

# 相机示例

打开会话、抓帧、读标定与成像控制，入口是五路 `robot.<*_camera>()`。

> 本页与 [Python 示例](../../python/reference/camera.md) 逐项对应。接口全表见 [相机示例](../reference/camera.md)。

## 打开会话并抓一帧

```cpp
auto cam = robot.head_camera();

std::vector<std::unique_ptr<fabot::camera::StreamProfile>> profiles;
// 按需构造 profile；留空表示用设备默认
const auto session = cam.open(std::move(profiles));
std::cout << "session open\n";

const auto frame = cam.capture({fabot::camera::StreamKind::COLOR});
```

## 抓取一路 JPEG

```cpp
const auto jpeg = cam.capture_compressed();
std::cout << jpeg.width << 'x' << jpeg.height
          << " bytes=" << jpeg.data.size() << '\n';
```

## 读标定

```cpp
const auto calibration = cam.get_calibration();
// calibration 是 CameraCalibration；get_intrinsics 是同一方法的别名
```

## 成像控制

```cpp
const auto imaging = cam.get_imaging();
const auto applied = cam.set_imaging(
    imaging.color, imaging.depth, fabot::camera::AutoExposureStrategy::AUTO);
```

先读再改，未显式设置的字段会回到默认值。

## 订阅彩色流

```cpp
auto channel = cam.color();          // 缺省 Latest，丢旧帧是预期行为
auto sub = channel.on_frame([](fabot::camera::ColorChannelEvent event) {
    if (auto* frame = std::get_if<fabot::camera::ColorChannelFrame>(&event)) {
        // frame->payload
    }
});
```

## 收尾

```cpp
cam.close();
```

:::note 同机优先共享内存
`perf_frame_shm()` 能量化共享内存分帧时延。同机与跨机的量级差很大，先在本机测一遍。
:::

## 相关

- [相机 Camera](../reference/camera.md)：15 路通道
- [事件与数据通道](../usage/data/events-channels.md)：QoS 与订阅生命周期
