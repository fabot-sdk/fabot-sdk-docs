---
title: 机械臂示例
status: draft
owner: fabot-core
updated: 2026-12-30
---

# 机械臂示例

控制左臂或右臂做关节与末端位姿运动，并订阅状态流。运动类 Operation 只收 request 对象，这是 C++ 与 Python 的主要调用差异。

> 本页与 [Python 示例](../../python/reference/arm.md) 逐项对应。接口全表见 [机械臂示例](../reference/arm.md)。

## 使能并执行关节运动

> 示例要求驱动支持使能控制。络石左右臂均不支持 `get_enable` 和 `set_enable`，请勿在这些机型上运行此使能示例。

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

左右臂共享掩码、目标力、行程软限、清零和贴合配置。旧控制器对下面的新接口返回 `NotSupported`。

```cpp
const auto status = robot.left_arm().get_compliance_status();
robot.left_arm().set_surface_tracking(false, 0.0);
const auto stiffness = robot.left_arm().get_cartesian_impedance();

fabot::types::Pose3d start;
start.x = 0.30; start.y = 0.10; start.z = 0.40; start.qw = 1.0; start.frame_id = "arm_base";
fabot::types::Pose3d end = start;
end.x = 0.32;
fabot::types::Point3d mid;
mid.x = 0.31; mid.y = 0.12; mid.z = 0.40;

fabot::arm::CompliancePathMove path;
path.waypoints.push_back(std::make_unique<fabot::types::Pose3d>(start));
path.waypoints.push_back(std::make_unique<fabot::types::Pose3d>(end));
path.kinds = {fabot::arm::CompliancePathKind::LINE, fabot::arm::CompliancePathKind::ARC};
path.via.push_back(std::make_unique<fabot::types::Point3d>(mid));
auto op = robot.left_arm().move_compliance_path(path);

auto applied = robot.left_arm().servo_pose(start, "tool_tip");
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

## 导纳拖拽

只作用于这一条臂。`DISABLED` 回到位置控制；`LOW` 与 `HIGH` 进入关节阻抗拖拽，当前控制器上读回都是 `HIGH`。

```cpp
using fabot::arms::ImpedanceMode;
auto mode = robot.left_arm().get_impedance();
robot.left_arm().set_impedance(ImpedanceMode::LOW);
robot.left_arm().set_impedance(ImpedanceMode::DISABLED);
```

## 相关

- [机械臂 Arm](../reference/arm.md)：完整接口与默认超时
- [命令与长时操作](../usage/basics/commands-operations.md)：Operation 语义
- [事件与数据通道](../usage/data/events-channels.md)：通道订阅
