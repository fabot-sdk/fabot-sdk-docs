---
title: 遥操作示例
status: draft
owner: fabot-core
updated: 2026-12-29
---

# 遥操作示例

> 手柄与 VR 共用目标管理器。一次只允许一个输入源，禁止并行发送 SDK 运动指令。切换前先松开摇杆，按现场规程退回 HOLD（手柄 LB+B，VR X），核对实体停稳。拔线、关闭页面或停止技能都不能保证停稳。异常时使用现场急停。

## 读取手柄状态

```cpp
auto& joy = robot.skills().joystick_teleop();
if (joy.is_available()) {
    if (const auto state = joy.status()) {
        std::cout << state->phase << ' ' << state->connected << ' ' << state->driver << std::endl;
        if (state->mode_known) {
            std::cout << state->control_mode << ' ' << state->speed_level << std::endl;
        }
    }
}
```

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
    (void)robot.skills().vr_teleop().close_session(opened->session_id);
}
```

机载 PICO 预览需要 XRT。仅预览时保留默认的 `execution_path`。

## 相关

- [遥操作 Teleop](../reference/teleop.md)
- [手柄遥操 JoystickTeleop](../reference/skills/joystick_teleop.md)
- [VR 遥操 VrTeleop](../reference/skills/vr_teleop.md)
