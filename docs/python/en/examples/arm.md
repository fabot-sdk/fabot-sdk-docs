---
title: Arm example
status: draft
owner: fabot-core
updated: 2026-12-30
---

# Arm example

Drive the left (`robot.left_arm`) or right (`robot.right_arm`) arm with joint motion and end-effector pose motion, and subscribe to live state streams. The long-running task model is in [Commands & Operations](../usage/basics/commands-operations.md), channels in [Events & Data Channels](../usage/data/events-channels.md), and the full API in [Arm](../reference/arm.md).

## Enable and move the joints

> This example requires a driver that supports enable control. Both Rokae arms reject `get_enable` and `set_enable`. Do not run this enable sequence on those models.

Enable the arm with `set_enable` first; `move_joint` returns a long-running Operation — poll progress with `events()` and read the result once terminal. The goal is a `JointPositions` (radians, one per joint); Timing comes from `mode` (`TimingMode`): `DEFAULT` keeps the slot limits and default duration, `DURATION` sets the total time via `duration`, and `VELOCITY` solves a time-optimal duration from the `velocity` / `acceleration` / `jerk` constraints.

```python
from fabot import Robot
from fabot.core import OperationState
from fabot.types import JointPositions
from fabot.types.TimingMode import TimingMode

with Robot.connect("127.0.0.1", 7557) as robot:
    robot.wait_ready(["left_arm"])

    print("enable:", robot.left_arm.set_enable(True))

    positions = list(robot.left_arm.get_joint().positions)
    positions[1] += 0.2                       # rotate joint 2 by 0.2 rad
    op = robot.left_arm.move_joint(JointPositions(positions=positions), mode=TimingMode.DURATION, duration=2.0)

    for snap in op.events(poll_timeout_ms=200, timeout_ms=30000):
        if snap.feedback is not None:
            print("progress:", snap.feedback.progress, snap.feedback.status_message)
        if snap.terminal:
            break

    if snap.state is OperationState.Succeeded:
        print("arrived:", snap.result.status_message)
    else:
        print("failed:", snap.error)
```

Notes:

- `feedback` is a `Progress` (`progress` / `status_message`) and may be `None` right after submission; the terminal `result` is an `Outcome` (`success` / `status_message`) and failures are read from `error`, see [Error Handling](../usage/diagnostics/errors.md).
- Every motion Operation on one arm shares the `arm` resource with policy `queue`, so new tasks line up. `op.cancel()` stops the current one.
- `op.wait(timeout=30.0)` is the shortcut for waiting: it returns `result` on success and raises on failure.

## Move by end-effector pose

`move_pose` takes a `Pose3d` (`x` / `y` / `z` in meters, `qx` / `qy` / `qz` / `qw`). The reference frame comes from `target.frame_id` (empty means `arm_base`); `end_frame` empty means the active tool TCP, or the flange without a tool.

```python
from fabot.types import Pose3d

pose = Pose3d(x=0.3, y=0.0, z=0.4, qw=1.0, frame_id="arm_base")   # no rotation

op = robot.right_arm.move_pose(pose, position_tolerance=0.01, mode=TimingMode.DURATION, duration=3.0)
snap = op.get(timeout=30.0)
print(snap.state, snap.result)

# Relative to the current pose:
# robot.right_arm.move_pose_relative(Pose3d(x=0.05, qw=1.0))
# Through waypoints:
# robot.right_arm.move_pose_path([pose, Pose3d(x=0.35, z=0.45, qw=1.0)])
```

## Read the wrench and run compliance

`get_wrench()` reads the raw wrench and `get_filtered_wrench()` the filtered one; `set_wrench_zero()` performs a zero-offset calibration. Compliance is configured with `set_compliance_mask` / `set_compliance_wrench`.

```python
print(robot.right_arm.get_filtered_wrench())
robot.right_arm.set_wrench_zero()            # zero while unloaded

robot.right_arm.set_compliance_mask([0.0, 0.0, 0.0, 0.0, 0.0, 0.0])
print(robot.right_arm.get_compliance_mask())
```

Left and right arms share the mask, force setpoint, stroke limits, zeroing, and surface-tracking settings. Older controllers return `NotSupported` for the new APIs below.

```python
from fabot.capabilities.arm import CompliancePathKind
from fabot.types import Point3d, Pose3d

print(robot.left_arm.get_compliance_status())
robot.left_arm.set_surface_tracking(enable=False, max_bias_angle=0.0)
print(robot.left_arm.get_cartesian_impedance())

start = Pose3d(x=0.30, y=0.10, z=0.40, qw=1.0, frame_id="arm_base")
end = Pose3d(x=0.32, y=0.10, z=0.40, qw=1.0, frame_id="arm_base")
mid = Point3d(x=0.31, y=0.12, z=0.40)
op = robot.left_arm.move_compliance_path(
    [start, end],
    kinds=[CompliancePathKind.LINE, CompliancePathKind.ARC],
    via=[mid],
)
print(op.wait(timeout=30.0))
```

Pose servo can name the controlled end frame. An empty string sends the original request:

```python
applied = robot.left_arm.servo_pose(start, end_frame="tool_tip")
```

## Tune arrival thresholds

`set_arrival_thresholds` replaces the slot's arrival criteria; arrival requires two consecutive samples inside the thresholds.

```python
applied = robot.left_arm.set_arrival_thresholds(
    joint_tolerance=0.01,            # joint L2 error in radians
    pose_position_tolerance=0.005,   # position error in meters
    pose_orientation_tolerance=0.02, # 1 - |dot(q, q_target)|
    wait_timeout=8.0,                # extra arrival budget in seconds
)
print(applied.outcome.success)
if applied.applied is not None:
    print(applied.applied.joint_tolerance, applied.applied.wait_timeout)
```

## Subscribe to the joint stream

`joint()` opens the joint-state stream; iterate with `frames()` and `close()` when done. The frame `payload` is a `JointState` (`positions` / `velocities` / `efforts` / `stamp_ns`). Use `pose()` for end-effector poses and `wrench()` / `filtered_wrench()` for wrenches.

```python
ch = robot.left_arm.joint(qos_profile="latest")
try:
    for frame in ch.frames(poll_timeout_ms=100, timeout_ms=5000):
        print(frame.sequence, frame.payload.positions)
finally:
    ch.close()
```

## Admittance drag

The call affects this arm only. `DISABLED` restores position control. `LOW` and `HIGH` select joint-impedance drag; on the current controller both read back as `HIGH`.

```python
from fabot.capabilities.arms import ImpedanceMode

print(robot.left_arm.get_impedance())
robot.left_arm.set_impedance(ImpedanceMode.LOW)
robot.left_arm.set_impedance(ImpedanceMode.DISABLED)
```

## Related links

- [Arm](../reference/arm.md)
- [Commands & Operations](../usage/basics/commands-operations.md)
- [Events & Data Channels](../usage/data/events-channels.md)
- [Frames & Transforms](../reference/frames.md)
