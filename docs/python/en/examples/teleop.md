---
title: Teleop example
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Teleop example

The former `teleop` capability slot has been removed. Joystick teleop uses `robot.skills.joystick_teleop`. VR teleop uses `robot.skills.vr_teleop`. See [Teleop](../reference/teleop.md).

Preview does not send motion commands. Real-robot follow is off by default. The examples below read capabilities and status, and may open a preview session. Takeover steps need on-site authorization and are not a default runnable path.

## Read joystick capabilities and status

```python
from fabot import Robot

with Robot.connect("127.0.0.1", 7557) as robot:
    joy = robot.skills.joystick_teleop
    if not joy.is_available:
        raise RuntimeError("joystick_teleop unavailable")
    caps = joy.get_capabilities()
    print(caps.backend, caps.mode, caps.canControl, caps.reason)
    print(joy.status())
```

## Open a joystick preview session

`start` requires `backend` and `mode` from `get_capabilities()`. This step only opens preview.

```python
caps = robot.skills.joystick_teleop.get_capabilities()
op = robot.skills.joystick_teleop.start(backend=caps.backend or "", mode=caps.mode or "")
info = op.wait(timeout=15.0)
print(info.sessionId if info else None)
```

`enable` requests takeover. Real-robot follow is off by default; call it only with on-site authorization.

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
caps = robot.skills.vr_teleop.get_capabilities()
op = robot.skills.vr_teleop.open_session(protocol_major=caps.protocolMajor)
opened = op.wait(timeout=15.0)
print(opened.sessionId if opened else None)
if opened is not None:
    robot.skills.vr_teleop.close_session(session_id=opened.sessionId or "")
```

`acquire_control` and `request_follow` need on-site authorization. Onboard PICO preview needs `robot.services.xrt`.

## See also

- [Teleop](../reference/teleop.md)
- [Joystick Teleop JoystickTeleop](../reference/skills/joystick_teleop.md)
- [VR Teleop VrTeleop](../reference/skills/vr_teleop.md)
