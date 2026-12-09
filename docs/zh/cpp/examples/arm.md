---
title: 机械臂示例
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 机械臂示例

控制左臂或右臂做关节与末端位姿运动，并订阅状态流。运动类 Operation 只收 request 对象，这是 C++ 与 Python 的主要调用差异。

> 本页与 [Python 示例](../../python/reference/arm.md) 逐项对应。接口全表见 [机械臂示例](../reference/arm.md)。

## 使能并执行关节运动

```cpp
auto left = robot.left_arm();

if (!left.get_enable()) {
    left.set_enable(true);
}

fabot::arm::JointMove move;
move.target = std::make_unique<fabot::types::JointPositions>();
move.target->positions = {0.0, -0.5, 0.0, -1.2, 0.0, 1.0, 0.0};
move.mode = fabot::types::TimingMode::DURATION;
move.duration = 2.0;
move.wait_timeout = 10.0;

auto op = left.move_joint(move);
auto snapshot = op.get();
while (!snapshot.is_terminal()) {
    std::this_thread::sleep_for(std::chrono::milliseconds{100});
    snapshot = op.get();
}
if (snapshot.state != fabot::client::codegen::OperationState::Succeeded) {
    std::cerr << "move failed\n";
}
```

## 按末端位姿运动

```cpp
fabot::arm::PoseMove pose;
pose.target = std::make_unique<fabot::types::Pose3d>();
pose.target->x = 0.3;
pose.target->y = 0.0;
pose.target->z = 0.4;
pose.target->qw = 1.0;
pose.target->frame_id = "arm_base";
pose.position_tolerance = 0.01;
pose.mode = fabot::types::TimingMode::DURATION;
pose.duration = 3.0;

auto op = robot.right_arm().move_pose(pose);
```

## 读六维力并做柔顺控制

```cpp
const auto wrench = robot.right_arm().get_wrench();
std::cout << wrench.force.x << ' ' << wrench.force.y << ' ' << wrench.force.z << '\n';

robot.right_arm().set_compliance_mask(std::vector<double>{1.0, 1.0, 0.0, 0.0, 0.0, 0.0});
robot.right_arm().set_compliance_linear_limit(0.02);
```

## 订阅关节流

```cpp
auto channel = robot.left_arm().joint();          // 缺省 Latest
auto sub = channel.on_frame([](fabot::arm::JointChannelEvent event) {
    if (auto* frame = std::get_if<fabot::arm::JointChannelFrame>(&event)) {
        // frame->payload.positions
    }
});
// sub 析构即退订；离开前显式 close
channel.close();
```

## 相关

- [机械臂 Arm](../reference/arm.md)：完整接口与默认超时
- [命令与长时操作](../usage/basics/commands-operations.md)：Operation 语义
- [事件与数据通道](../usage/data/events-channels.md)：通道订阅
