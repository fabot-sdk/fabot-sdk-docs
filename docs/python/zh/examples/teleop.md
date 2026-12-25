---
title: 遥操作示例
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 遥操作示例

原先的 `teleop` 能力槽位已经删除。手柄用 `robot.skills.joystick_teleop`，VR 用 `robot.skills.vr_teleop`。接口见 [遥操作 Teleop](../reference/teleop.md)。

预览不发运动指令。真机跟随默认关闭。下面的示例以读能力、读状态和打开预览为主；接管步骤需要现场授权，不要当成默认可跑通。

## 读取手柄能力与状态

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

## 打开手柄预览会话

`start` 需要显式传入 `backend` 与 `mode`，取值来自 `get_capabilities()`。这一步只打开预览。

```python
caps = robot.skills.joystick_teleop.get_capabilities()
op = robot.skills.joystick_teleop.start(backend=caps.backend or "", mode=caps.mode or "")
info = op.wait(timeout=15.0)
print(info.sessionId if info else None)
```

`enable` 会申请接管。真机跟随默认关闭，只有现场授权后才调用。

## 读取 VR 能力与采集状态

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

## 打开 VR 预览会话

`open_session` 必须传入 `protocol_major`。默认 `requested_grant` 是预览。

```python
caps = robot.skills.vr_teleop.get_capabilities()
op = robot.skills.vr_teleop.open_session(protocol_major=caps.protocolMajor)
opened = op.wait(timeout=15.0)
print(opened.sessionId if opened else None)
if opened is not None:
    robot.skills.vr_teleop.close_session(session_id=opened.sessionId or "")
```

`acquire_control` 与 `request_follow` 需要现场授权。机载 PICO 预览需要 `robot.services.xrt`。

## 相关

- [遥操作 Teleop](../reference/teleop.md)
- [手柄遥操 JoystickTeleop](../reference/skills/joystick_teleop.md)
- [VR 遥操 VrTeleop](../reference/skills/vr_teleop.md)
