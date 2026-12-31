---
title: 遥操作示例
status: draft
owner: fabot-core
updated: 2026-12-29
---

# 遥操作示例

> 手柄与 VR 共用目标管理器。一次只允许一个输入源，禁止并行发送 SDK 运动指令。切换前先松开摇杆，按现场规程退回 HOLD（手柄 LB+B，VR X），核对实体停稳。拔线、关闭页面或停止技能都不能保证停稳。异常时使用现场急停。

## 读取手柄状态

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

机载 PICO 预览需要 XRT。仅预览时保留默认的 `execution_path`。

## 相关

- [遥操作 Teleop](../reference/teleop.md)
- [手柄遥操 JoystickTeleop](../reference/skills/joystick_teleop.md)
- [VR 遥操 VrTeleop](../reference/skills/vr_teleop.md)
