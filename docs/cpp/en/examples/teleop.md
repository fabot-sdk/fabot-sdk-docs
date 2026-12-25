---
title: Teleop Example
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Teleop Example

The former `teleop` capability slot has been removed. Joystick teleop uses `robot.skills().joystick_teleop()`. VR teleop uses `robot.skills().vr_teleop()`.

Preview does not send motion commands. Real-robot follow is off by default. The examples below read capabilities and status, and may open a preview session. Takeover steps need on-site authorization.

## Read joystick capabilities and status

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

## Open a joystick preview session

`start` takes an `OpenSession` request. Set `backend` and `mode`.

```cpp
::fabot::joystick_teleop::OpenSession request;
const auto caps = robot.skills().joystick_teleop().get_capabilities();
request.backend = caps.backend;
request.mode = caps.mode;
auto op = robot.skills().joystick_teleop().start(request);
const auto info = op.wait(std::chrono::seconds{15});
```

`enable` requests takeover. Real-robot follow is off by default; call it only with on-site authorization.

## Read VR capabilities and capture status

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

## Open a VR preview session

`open_session` requires `protocol_major`. The default grant is preview.

```cpp
::fabot::vr_teleop::OpenSessionOptions request;
request.protocol_major = robot.skills().vr_teleop().get_capabilities().protocol_major;
auto op = robot.skills().vr_teleop().open_session(request);
const auto opened = op.wait(std::chrono::seconds{15});
if (opened) {
    robot.skills().vr_teleop().close_session(opened->session_id);
}
```

`acquire_control` and `request_follow` need on-site authorization. Onboard PICO preview needs the `xrt` platform service.

## See also

- [Teleop](../reference/teleop.md)
- [Joystick Teleop JoystickTeleop](../reference/skills/joystick_teleop.md)
- [VR Teleop VrTeleop](../reference/skills/vr_teleop.md)
