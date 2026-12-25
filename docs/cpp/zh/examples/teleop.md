---
title: 遥操作示例
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 遥操作示例

原先的 `teleop` 能力槽位已经删除。手柄用 `robot.skills().joystick_teleop()`，VR 用 `robot.skills().vr_teleop()`。

预览不发运动指令。真机跟随默认关闭。下面的示例以读能力、读状态和打开预览为主；接管步骤需要现场授权。

## 读取手柄能力与状态

```cpp
auto& joy = robot.skills().joystick_teleop();
if (!joy.is_available()) {
    return;
}
const auto caps = joy.get_capabilities();
std::cout << caps.backend << ' ' << caps.mode << ' ' << caps.can_control << '\n';
if (const auto status = joy.status()) {
    std::cout << status->phase << '\n';
}
```

## 打开手柄预览会话

`start` 只接受 `OpenSession` 请求，必须填写 `backend` 与 `mode`。

```cpp
::fabot::joystick_teleop::OpenSession request;
const auto caps = robot.skills().joystick_teleop().get_capabilities();
request.backend = caps.backend;
request.mode = caps.mode;
auto op = robot.skills().joystick_teleop().start(request);
const auto info = op.wait(std::chrono::seconds{15});
```

`enable` 会申请接管。真机跟随默认关闭，只有现场授权后才调用。

## 读取 VR 能力与采集状态

```cpp
auto& vr = robot.skills().vr_teleop();
if (!vr.is_available()) {
    return;
}
const auto caps = vr.get_capabilities();
std::cout << caps.protocol_major << ' ' << static_cast<int>(caps.available_grant) << '\n';
std::cout << static_cast<int>(vr.get_session().phase) << '\n';
std::cout << vr.get_capture_status().phase << '\n';
```

## 打开 VR 预览会话

`open_session` 必须填写 `protocol_major`。默认授权是预览。

```cpp
::fabot::vr_teleop::OpenSessionOptions request;
request.protocol_major = robot.skills().vr_teleop().get_capabilities().protocol_major;
auto op = robot.skills().vr_teleop().open_session(request);
const auto opened = op.wait(std::chrono::seconds{15});
if (opened) {
    robot.skills().vr_teleop().close_session(opened->session_id);
}
```

`acquire_control` 与 `request_follow` 需要现场授权。机载 PICO 预览需要平台服务 `xrt`。

## 相关

- [遥操作 Teleop](../reference/teleop.md)
- [手柄遥操 JoystickTeleop](../reference/skills/joystick_teleop.md)
- [VR 遥操 VrTeleop](../reference/skills/vr_teleop.md)
