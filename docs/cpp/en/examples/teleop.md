---
title: Teleop Example
status: draft
owner: fabot-core
updated: 2026-12-29
---

# Teleop Example

> Joystick and VR share a target manager. Use one input source at a time and never send concurrent SDK motion commands. Release the sticks, return to HOLD per site procedure (LB+B on the gamepad or X in VR) and verify physical standstill before switching. Unplugging, closing the page or stopping the skill cannot guarantee a stop. Use the site emergency stop in an emergency.

## Read joystick status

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
    (void)robot.skills().vr_teleop().close_session(opened->session_id);
}
```

Onboard PICO preview requires XRT. Leave `execution_path` at its default for preview.

## See also

- [Teleop](../reference/teleop.md)
- [Joystick Teleop JoystickTeleop](../reference/skills/joystick_teleop.md)
- [VR Teleop VrTeleop](../reference/skills/vr_teleop.md)
