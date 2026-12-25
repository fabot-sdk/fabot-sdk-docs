---
title: 示例索引
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 示例索引

本区是按能力组织的 C++ 示例，与 [Python 示例](../../python/index.md) 逐页对应。每个示例都是一个可以放进 `main.cpp` 的完整片段，依赖 CMake 工程已经能 `find_package(fabot_sdk)`（见 [安装 C++ SDK](../getting-started/install.md)）。

连接约定：控制面在另一台主机时把 `127.0.0.1` 换成它的地址，端口默认 7557。

```cpp
auto result = fabot::Robot::connect("127.0.0.1", 7557).get();
if (!result) {
    return 1;
}
auto robot = std::move(result.value());
robot.wait_ready();
// …
robot.close();
```

## 已有示例

| 主题 | 页面 |
|------|------|
| 整机：急停与故障事件 | [robot.md](./robot.md) |
| 底盘 | [chassis.md](./chassis.md) |
| 全身运动 | [motion.md](./motion.md) |
| 机械臂 | [arm.md](./arm.md) |
| 双臂 | [arms.md](./arms.md) |
| 躯干 | [body.md](./body.md) |
| 夹爪 | [gripper.md](./gripper.md) |
| 灵巧手 | [hand.md](./hand.md) |
| 头部 | [head.md](./head.md) |
| 面屏 | [screen.md](./screen.md) |
| 灯效 | [light.md](./light.md) |
| 电源 | [power.md](./power.md) |
| 升降柱 | [lift.md](./lift.md) |
| 相机 | [camera.md](./camera.md) |
| 语音 | [voice.md](./voice.md) |
| 遥操作 | [teleop.md](./teleop.md)。旧能力槽位已删除，当前入口见 [joystick_teleop](../reference/skills/joystick_teleop.md) / [vr_teleop](../reference/skills/vr_teleop.md) |
| IO | [io.md](./io.md) |
| 坐标系 | [frames.md](./frames.md) |
| Mock | [mock.md](./mock.md) |
| 配置 | [configuration.md](./configuration.md) |
