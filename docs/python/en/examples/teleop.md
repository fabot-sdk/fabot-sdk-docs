---
title: Teleop example
status: draft
owner: fabot-core
updated: 2026-12-29
---

# Teleop example

> Joystick and VR share a target manager. Use one input source at a time and never send concurrent SDK motion commands. Release the sticks, return to HOLD per site procedure (LB+B on the gamepad or X in VR) and verify physical standstill before switching. Unplugging, closing the page or stopping the skill cannot guarantee a stop. Use the site emergency stop in an emergency.

## Read joystick status

```python
from fabot import Robot

with Robot.connect() as robot:
    joy = robot.skills.joystick_teleop
    if joy.is_available:
        state = joy.status()
        if state is not None:
            print(state.phase, state.connected, state.driver)
            if state.mode_known:
                print(state.control_mode, state.speed_level)
```

## Read VR capabilities and capture status

```python
from fabot import Robot

with Robot.connect("127.0.0.1", 7557) as robot:
    vr = robot.skills.vr_teleop
    if not vr.is_available:
        raise RuntimeError("vr_teleop unavailable")
    caps = vr.get_capabilities()
    print(caps.protocolMajor, caps.availableGrant, caps.onboardCapture)
    print(vr.get_session().phase)
    print(vr.get_capture_status().phase, vr.get_capture_status().connected)
```

## Open a VR preview session

`open_session` requires `protocol_major`. The default `requested_grant` is preview.

```python
from fabot import Robot

with Robot.connect() as robot:
    vr = robot.skills.vr_teleop
    caps = vr.get_capabilities()
    opened = vr.open_session(protocol_major=caps.protocolMajor).wait(timeout=15.0)
    if opened is not None:
        try:
            print(opened.snapshot.phase)
        finally:
            vr.close_session(session_id=opened.sessionId)
```

Onboard PICO preview requires XRT. Leave `execution_path` at its default for preview.

## See also

- [Teleop](../reference/teleop.md)
- [Joystick Teleop JoystickTeleop](../reference/skills/joystick_teleop.md)
- [VR Teleop VrTeleop](../reference/skills/vr_teleop.md)
