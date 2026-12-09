---
title: 面屏示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 面屏示例

文本、图片与视频显示，入口是 `robot.screen()`。写类命令统一返回 `ScreenStatusApplied`。

> 本页与 [Python 示例](../../python/reference/screen.md) 逐项对应。接口全表见 [面屏示例](../reference/screen.md)。

## 显示文本

```cpp
const auto applied = robot.screen().show_text("Hello, fabot!");
if (applied.outcome && !applied.outcome->success) {
    std::cerr << applied.outcome->status_message << '\n';
}
```

## 显示图片与播放视频

```cpp
robot.screen().show_image("file:///opt/media/logo.png");
robot.screen().play_video("file:///opt/media/demo.mp4", /*loop=*/true);
```

URI 要能被机器人侧访问到——传的是路径，不是本地文件句柄。

## 停止与电量角标

```cpp
robot.screen().set_battery(85);
robot.screen().stop();
```

## 读当前状态

```cpp
const auto state = robot.screen().get_status();
// state.status->activity 是 Activity（Idle / Image / Video）
```

## 相关

- [面屏 Screen](../reference/screen.md)
- [交互](../index.md)：面屏、灯效与语音
