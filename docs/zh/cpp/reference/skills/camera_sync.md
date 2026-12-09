---
title: 多相机同步 CameraSync
status: draft
description: C++ CameraSync 技能：按时间戳配对多相机帧集，查询同步组、抓取同步帧集并订阅两路通道。
owner: fabot-core
updated: 2026-12-09
---

# 多相机同步 CameraSync

把多路相机的帧按时间戳配对成同一时刻的帧集。入口是 `robot.skills().camera_sync()`，返回类型继承 `fabot::fabot_camera_sync::FabotCameraSyncProxy`。

头文件：`<fabot/skills.hpp>`、`<fabot/capabilities/fabot_camera_sync/fabot_camera_sync_proxy.hpp>`。

## 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `get_sync_groups` | Command | 1000 ms | 查询已配置的同步组 `SyncGroupList` |
| `capture_synced` | Command | 10000 ms | 抓取一组同步帧 `SyncedFrameSetWire` |
| `sync_groups` | Channel | — | 同步组变化流 |
| `synced_frames` | Channel | — | 同步帧流 |
| `get_config` / `set_config` | Command | — | 类型化配置读写 |

## 抓取同步帧集

```cpp
auto& sync = robot.skills().camera_sync();

const auto groups = sync.get_sync_groups();
for (const auto& group : groups.groups) {
    std::cout << group.id << '\n';
}

// 用组 id 抓一组同步帧；组 id 为空时用默认组
const auto frames = sync.capture_synced("front_pair");
```

`capture_synced` 的完整参数依次是：组 id（默认空）、`wait_for_fresh`（默认 true）、`timeout_ms`（默认 5000）、`transport_hint`（默认 `AUTO`）、`client_boot_id`（默认空），最后是命令超时（默认 10000 ms）。

:::note 返回的是线协议类型
C++ 直接返回 `SyncedFrameSetWire`，不像 Python 那样水合成友好结构。字段以生成头为准。
:::

## 相关

- [技能概览](./index.md)
- [相机 Camera](../camera.md)：单相机抓帧与通道
- [多相机同步（Python）](../../../python/reference/skills/camera_sync.md)：同一能力的 Python 参考
