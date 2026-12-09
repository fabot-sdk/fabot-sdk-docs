---
title: CameraSync
status: draft
description: The C++ CameraSync skill — pair multi-camera frames by timestamp, list sync groups, capture synced frame sets and subscribe to two channels.
owner: fabot-core
updated: 2026-12-09
---

# CameraSync

Pairs frames from several cameras by timestamp into one frame set. The entry is `robot.skills().camera_sync()`, whose type derives from `fabot::fabot_camera_sync::FabotCameraSyncProxy`.

Headers: `<fabot/skills.hpp>`, `<fabot/capabilities/fabot_camera_sync/fabot_camera_sync_proxy.hpp>`.

## Method index

| Name | Kind | Default timeout | Meaning |
|------|------|-----------------|---------|
| `get_sync_groups` | Command | 1000 ms | List configured sync groups `SyncGroupList` |
| `capture_synced` | Command | 10000 ms | Capture one synced frame set `SyncedFrameSetWire` |
| `sync_groups` | Channel | — | Sync-group change stream |
| `synced_frames` | Channel | — | Synced-frame stream |
| `get_config` / `set_config` | Command | — | Typed config read/write |

## Capturing a synced frame set

```cpp
auto& sync = robot.skills().camera_sync();

const auto groups = sync.get_sync_groups();
for (const auto& group : groups.groups) {
    std::cout << group.id << '\n';
}

// Capture with a group id; an empty id uses the default group
const auto frames = sync.capture_synced("front_pair");
```

`capture_synced` takes, in order: group id (default empty), `wait_for_fresh` (default true), `timeout_ms` (default 5000), `transport_hint` (default `AUTO`), `client_boot_id` (default empty), and finally the command timeout (default 10000 ms).

:::note Wire types are returned directly
C++ returns `SyncedFrameSetWire` rather than hydrating a friendly shape as Python does. Take fields from the generated header.
:::

## See also

- [Skills Overview](./index.md)
- [Camera](../camera.md): per-camera capture and channels
- [CameraSync (Python)](../../../python/reference/skills/camera_sync.md): the same capability in the Python reference
