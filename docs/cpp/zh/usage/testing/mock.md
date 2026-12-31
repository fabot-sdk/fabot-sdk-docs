---
title: Mock
status: draft
description: 用 Robot::mock() 离线开发：MockRobot 的类型化访问器、每个模块的 on_<method> 钩子、MockBackend 的命令 / 操作 / 订阅注入，以及通道帧与事件的推送。
owner: fabot-core
updated: 2026-12-31
---

# Mock

`fabot::Robot::mock()` 返回 `MockRobot`，不打开任何传输。它注册了与真机相同的一组槽位，每个命令与操作都有缺省 stub，因此没有硬件也能跑通完整调用链。

头文件：`<fabot/robot.hpp>`、`fabot_client_cpp/mock_backend.hpp`，以及各模块的 `<id>_mock_proxy.hpp`。

## 基本用法

```cpp
#include <fabot/robot.hpp>

auto robot = fabot::Robot::mock();     // 返回 MockRobot
std::cout << robot.has_adapter("voice") << '\n';
robot.close();
```

缺省返回值是各类型的默认构造值。要让调用返回有意义的响应，注入钩子。

## 按槽位混用

`connect` 有两个带 `MockSlots` 的重载，另外 `from_backend` 也有一个。它们返回 `MockRobot`。`from_config` 与 `from_endpoint` 不能带槽位列表。

列出的槽位只走本地 `on_*` 钩子。其余槽位和 `info()` 这类整机查询仍走真机连接。`is_mock_slot(slot_id)` 对列出的槽位返回 `true`。未知 id 抛 `std::invalid_argument`。空向量仍返回 `MockRobot`，但没有槽位被标成 Mock。

混用槽位在注册钩子之前调用会抛 `SdkError`，消息含 `is not stubbed`。`Robot::mock()` 上未设置的钩子仍返回默认构造值。未列出的槽位拒绝 `on_*`。

```cpp
auto future = fabot::Robot::connect(
    "127.0.0.1", 7557, {}, {}, fabot::MockSlots{"right_gripper"});
auto robot = std::move(future.get().value());
robot.right_gripper().on_get_opening([] { return 0.25; });
const auto mocked = robot.right_gripper().get_opening();
const auto live = robot.left_gripper().get_opening();
```

签名见 [Robot 门面](../../reference/robot.md)。

## MockRobot 的类型化访问器

`MockRobot` 是 `Robot` 的子类，同名访问器返回 Mock 版本：

```cpp
auto robot = fabot::Robot::mock();
robot.left_arm();      // fabot::arm::ArmMockProxy&
robot.head_camera();   // fabot::camera::CameraMockProxy&
robot.voice();         // fabot::voice::VoiceMockProxy&
```

槽位集合与真机一致：`body`、左右 `arm`、`arms`、左右 `hand`、左右 `gripper`、`head`、`chassis`、`power_1` / `power_2`、`io`、`motion`、五路 `camera`、`screen`、`light`、`voice`、`lift`。共 23 个槽位。

技能访问器是 `robot.skills().frame_align()` / `voice_aiui()` / `joystick_teleop()` / `vr_teleop()` / `dataset_record()`。在 Mock 连接上调用 `robot.scenarios().list()` 等方法会抛出 `std::invalid_argument`（`scenarios require a non-mock connection`）。

## 每个模块的钩子

每个能力模块有一个 `<Cap>ProxyMockHooks` 结构，字段是与命令同名的 `std::function`，前缀 `on_`，参数按线协议顺序展开。以机械臂为例：

```cpp
robot.left_arm().on_get_joint([] {
    fabot::types::JointState state;
    state.positions = {0.0, -0.5, 0.0, -1.2, 0.0, 1.0, 0.0};
    return state;
});

robot.left_arm().on_set_joint_velocity_limit([](./double value) {
    return value;                       // 回显
});

robot.left_arm().on_move_joint(
    [](./const fabot::types::JointPositions& target,
       double duration, double velocity, double acceleration,
       fabot::types::TimingMode mode,
       double position_tolerance, double wait_timeout, double jerk) {
        fabot::types::Outcome outcome;
        outcome.success = true;
        outcome.status_message = "mock move";
        return outcome;
    });
```

钩子名是 `on_` 加Proxy 方法名，参数列表按线协议展开（运动类方法是
`target, duration, velocity, acceleration, mode, position_tolerance, wait_timeout, jerk`）。
在没有被选为 Mock 的槽位上调钩子会抛 `std::logic_error{"mock hooks require Robot::mock() or a selected mock slot"}`。

未设置的钩子返回默认构造值，不会报错。

## 通道

Mock 默认**没有**通道订阅 stub，直接开通道会失败并提示 `"... is not stubbed"`。要测数据流，用 `MockBackend` 注入，再用 `Robot::from_backend` 构造：

```cpp
#include <fabot/robot.hpp>
#include <fabot_client_cpp/mock_backend.hpp>

auto backend = std::make_shared<fabot::client::MockBackend>();
backend->set_manager_connected(true);
backend->set_subscribe_handler(
    "left_arm", "joint",
    [](./const fabot::client::SubscribeOptions&) {
        fabot::client::ChannelDescriptor descriptor;
        descriptor.channel_id = "left_arm.joint";
        return fabot::client::Result<fabot::client::ChannelDescriptor>{descriptor};
    });
auto robot = fabot::Robot::from_backend(backend);
```

`ResolvedSlot` 只有 `plane_id`、`instance_id`、`registry_revision` 三个字段。

| 方法 | 用途 |
|------|------|
| `set_resolved(slot_id, ResolvedSlot)` | 覆盖某槽位的解析结果 |
| `set_command_handler(slot_or_cap, method, handler)` | 拦截命令 |
| `set_operation_handler(slot_or_cap, method, handler)` | 拦截操作 |
| `set_subscribe_handler(slot_or_cap, channel, handler)` | 拦截通道订阅 |
| `push_frame(channel_id, ChannelFrame)` | 推一帧数据 |
| `push_event(event)` | 推一条事件 |
| `push_log(record)` | 推一条日志 |
| `push_metric(record)` | 推一条指标 |
| `set_version(version)` | 设置 `robot.info().system_version`（默认 `"0.0.0"`） |
| `set_manager_connected(bool)` | 设置连接状态 |

命令与操作在没有匹配 handler 时失败，错误信息含 `is not stubbed`。操作 stub 的返回快照若 `state` 仍为 `Unknown`，会按 `Succeeded` 处理。

## 覆盖整机查询

```cpp
robot._client();                       // 底层 SystemClient
```

`MockBackend::set_version("1.2.0-alpha.5")` 写入产品版本，之后 `robot.info().system_version` 返回该字符串。未调用时默认为 `"0.0.0"`。

连接状态用 `connection()`：

```cpp
std::cout << robot.connection().connected() << '\n';   // mock 缺省为 true
```

## 典型用法

| 场景 | 做法 |
|------|------|
| 单元测试里验证调用编排 | 注入 `on_<method>` 钩子，断言返回值与调用参数 |
| 测数据流处理 | `MockBackend::set_subscribe_handler` + `push_frame` |
| 测状态机对事件的反应 | `MockBackend::push_event` |
| 测日志 / 指标上报 | `push_log` / `push_metric`，或读 `emitted_*` 回看已上报内容 |

## 相关

- [与 Python 的差异](./migration.md)：Mock 在两套 SDK 上的差别
- [核心类型](../basics/commands-operations.md)：Operation 与 Channel 的正常用法
- [Robot 门面](../../reference/robot.md)：`Robot::mock()` 在入口中的位置
