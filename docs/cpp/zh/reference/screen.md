---
title: 面屏 Screen
status: draft
description: C++ 面屏接口：文本、图片、视频显示与电量角标。
owner: fabot-core
updated: 2026-12-09
---

# 面屏 Screen

> 本页是 C++ 参考中的一个能力模块，与 [Python 文档同名页](../../python/reference/screen.md) 结构对应。

文本 / 图片 / 视频显示，外加电量角标。没有 Operation，也没有通道。

### 方法索引

| 名字 | 类型 | 默认超时 | 说明 |
|------|------|----------|------|
| `show_text` | Command | 1000 ms | 显示一行文本 |
| `show_image` | Command | 3000 ms | 显示图片（按 URI） |
| `play_video` | Command | 3000 ms | 播放视频，`loop` 默认 true |
| `stop` | Command | 1000 ms | 停止当前内容 |
| `get_status` | Command | 1000 ms | 当前状态 `ScreenStatusApplied` |
| `set_battery` | Command | 1000 ms | 设置电量角标 |
| `get_state` | Command | 1000 ms | `get_status` 的别名 |

写类命令统一返回 `ScreenStatusApplied`，里面是 `outcome`（`Outcome`，含 `success` / `status_message`）与 `status`（`ScreenStatus` 快照）。

```cpp
using namespace std::chrono_literals;
const auto applied = robot.screen().show_text("Hello, fabot!", 2000ms);
if (applied.outcome && !applied.outcome->success) {
    std::cerr << applied.outcome->status_message << '\n';
}
```

`show_image` / `play_video` 传的是 URI，不是本地文件句柄——路径要能被机器人侧访问到。

## 相关

- [C++ API 参考总览](./index.md)
