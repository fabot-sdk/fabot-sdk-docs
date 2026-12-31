---
title: 与 Python 的差异
status: draft
description: fabot C++ SDK 与 Python SDK 的逐项差异：调用形态、错误与诊断码、坐标系缺口、Mock 通道、命名别名、发布与安装通道，附 Python 写法到 C++ 写法的对照表。
owner: fabot-core
updated: 2026-12-31
---

# 与 Python 的差异

两套 SDK 同源同版本，类型名与方法名大体一致，可以直接把 Python 的页面当参照读。但有几处是**有意不同**的，从 Python 迁过来时必须知道。

## 自 1.2.0-beta.2 之后

- **双臂与全身分侧末端（破坏性变更）**：先升级服务端，再将 `arms` 与 `motion` 的共享 `end_frame` 拆为 `left_end_frame` / `right_end_frame`。C++ 查询请求换用 `fabot::arms::DualPoseQuery`（位置重载为 `get_pose(frame_id)` 或 `get_pose(frame_id, left_end_frame, right_end_frame)`），双臂与全身位姿运动请求结构体追加 `BySide`（如 `fabot::arms::PoseMoveBySide`、`fabot::motion::PoseMoveBySide`），`servo_pose` 指定末端时按左、右顺序传两个字符串。新版 `arms().get_pose()` 默认读各侧活动 TCP，需法兰读数时显式传 `"left_eef", "right_eef"`；任一侧缺反馈返回 `NotReady`。
- **手柄技能 1.3（1.2.0-beta.1）**：保留无参 `start()`，新增 `start(*job.binding)` 与 `fabot::joystick_teleop::StartOptions` 请求体重载（替代 `fabot::types::Empty`）。

## 自 1.2.0-alpha.4 起

- 从旧部署和场景删除 `fabot_camera_sync`，保持相机出流，改用 [FrameAlign](../../reference/skills/frame_align.md) 的 `capture` 或 `bundles`。删除旧视图与录制配方，改用 `list_sources()` 和 `sources_json`。
- 同步升级 SDK、控制台与机器人系统。模块状态移除 `controllable`。应用旧场景前先预览成员差异，补入需保留的服务。

## 一句话对照

| 方面 | Python | C++ |
|------|--------|-----|
| 槽位访问 | 属性 `robot.left_arm` | 方法 `robot.left_arm()` |
| 连接 | `Robot.connect(...)` 返回 `Robot` | 返回 `Future<Robot>`，要 `.get()` 取 `Result` |
| 失败 | 抛 `FabotError` 子类，带 `code` | 同步层抛 `fabot::client::SdkError`（`std::runtime_error` 子类，含 `code` 与诊断建议）；传输层返回 `Result` |
| 运动接口 | 展开为关键字参数 | 只收 request 对象 |
| 状态枚举 | `IntEnum`，可 `.name` | `enum class`，需自己转名字 |
| 坐标系 | `FrameSystem` + `matrix_to_pose` / `pose_to_matrix` | 同名方法已对齐（`tree` / `list_frames` / `wait_for_transform` / `set_default_tool` / `<fabot/frames.hpp>`），结果用 `fabot::tf::Result` |
| Mock 通道 | 有帧推送接口 | 需 `MockBackend` 注入 |
| 安装 | `pip install` / `fabot sdk` | 解压 zip + `fabot_sdk_install.sh` |
| 发布 | 随机器人系统带 wheel | 独立 zip，不进机器人系统 |

## 调用形态

### 槽位是方法

示例要求驱动支持使能控制。络石左右臂均不支持 `get_enable` 和 `set_enable`，请勿在这些机型上运行此使能示例。

```python
robot.left_arm.set_enable(True)
```

```cpp
robot.left_arm().set_enable(true);
```

C++ 的槽位访问器在取用时就会解析槽位；Pipeline 里要判断某能力在不在，用 `has_adapter("left_arm")`，而不是拦异常。

### 运动接口只收 request 对象

Python 把已知请求表展开成关键字参数；C++ 为了避开「连续 double 传错位置」的风险，运动类方法统一只收一个 request 对象。

Python：

```python
op = robot.left_arm.move_joint(
    JointPositions(positions=target),
    mode=TimingMode.DURATION,
    duration=2.0,
)
```

C++：

```cpp
fabot::arm::JointMove request;
request.target.positions = target;
request.mode = fabot::types::TimingMode::DURATION;
request.duration = 2.0;
auto op = robot.left_arm().move_joint(request);
```

字段名同时接受 camelCase 原名与 snake_case 别名。

这条差异只影响 `cpp_flatten: false` 的运动操作（`arm` / `arms` / `body` / `head` / `motion` / `chassis` / `gripper` / `hand` / `lift` 的 `move_*`）。其它命令仍会展开成普通参数，例如 `show_text("...")`、`set_volume(0.6)`。

### 连接返回 Future

```python
with Robot.connect("127.0.0.1", 7557) as robot:
    robot.wait_ready()
```

```cpp
auto result = fabot::Robot::connect("127.0.0.1", 7557).get();
if (!result) {
    return 1;
}
auto robot = std::move(result.value());
robot.wait_ready();
robot.close();          // 没有 RAII 守卫，需显式关闭
```

C++ 的 `Robot` 没有 `with` 的等价物：`close()` 要自己调。

## 错误与诊断码

Python 抛 `FabotError` 子类，`code` / `category` / `trace_id` 都在异常上。

C++ 分两层：

- 产品层（`Robot` 与槽位 Proxy）同步调用，失败抛 `fabot::client::SdkError`（`std::runtime_error` 子类），完整保留 `code`、`category` 以及 `diagnostics.description` / `advice`，并可配合 `fabot::Catalogs` 与 `fabot::format_diagnostic` 渲染本地化报告。
- 传输层（`SystemClient` / `SlotHandle`）返回 `Future<Result<T>>`，`Result::error()` 上的 `code` / `category` 完整。

诊断码的语义与文本两套 SDK 共用，查 [诊断码参考](../../reference/error-codes.md) 与 [文本目录 Catalogs](../../reference/catalogs.md)。

## 枚举没有名字

Python 的 `IntEnum` 有 `.name`；C++ 的 `enum class` 只有整数值，没有内置转字符串。需要打印时自己写 `switch`：

```cpp
const char* mode_name(fabot::client::RobotMode mode);
```

参见 [核心类型与枚举](../../reference/types.md) 里的枚举取值表。

## 坐标系对照

C++ 坐标系已补齐 `tree()`、`list_frames()`、`wait_for_transform(...)`、`set_default_tool(...)`、`scoped_frame(...)` 以及 `<fabot/frames.hpp>` 的 `matrix_to_pose` / `pose_to_matrix`，主要差别仅在返回与入参类型：

| 方面 | Python | C++ |
|------|--------|-----|
| 返回类型 | 直接返回 `Transform3d` 或抛异常 | `fabot::tf::Result<T>`（检查布尔值再读 `.value`） |
| 写边入参 | `(parent, child, transform)` | `fabot::tf::EdgeRecord` |
| 矩阵与位姿互转 | `fabot.frames.matrix_to_pose` / `pose_to_matrix` | `fabot::frames::matrix_to_pose` / `pose_to_matrix`（也可经 `robot.frames()` 调用） |

细节见 [坐标系](../../reference/frames.md)。

## Mock

| 能力 | Python | C++ |
|------|--------|-----|
| 基本 Mock | `Robot.mock()` | `Robot::mock()` |
| 注入命令返回值 | 给 proxy 挂 handler | `MockRobot` 的 `on_<method>` |
| 推送通道帧 | 有推送入口 | `MockBackend::set_subscribe_handler` + `push_frame` |
| 推送事件 | 有推送入口 | `MockBackend::push_event` |
| 系统版本（`info().system_version`） | `MockBackend.product_version`（默认 `"0.0.0"`） | `MockBackend::set_version` |

C++ 的通道默认不 stub，开通道会失败，这是最容易踩的一处。见 [Mock](./mock.md)。

## 命名别名

当前公开头不再生成下列旧名字，只保留实际方法：

| 已删除的名字 | 保留的方法 | 出现位置 |
|--------------|------------|----------|
| `get_joints` | `get_joint` | arm / arms / body / gripper / hand / head / motion |
| `get_intrinsics` | `get_calibration` | camera |
| `get_state` | `get_status` | light / screen / voice |
| `get_stations` | `get_station` | chassis |

`get_stations` 已从底盘代理删除。文档只写保留的方法名。

## 从 1.1.0 文档迁到当前开发线

下面这些改名 Python 与 C++ 相同，只是调用写成成员函数。新增的 `info` / `urdf` / `frame_align` / `host` / `tf` 见 [更新日志](../../changelog.md)。

| 1.1.0 文档 | 当前开发线 |
|------------|------------|
| `robot.state()` | `robot.status()`，返回 `RobotStatus`（含原 `mode` / `health`，以及槽位状态袋） |
| `robot.version()` | 已删除。系统版本用 `robot.info().system_version`；SDK 版本用 `fabot::Robot::sdk_version()` |
| `robot.estop().state()` | `robot.estop().status()` |
| `robot.logs().history(...)` | `robot.services().obs_collector().query_logs(...)` |
| `robot.obs().store()` | `robot.services().obs_collector().get_store()` |
| 服务句柄 `.state()` | `.status()` |
| `get_stations()` | 已删除，只用 `get_station()`。站点 id 改为 `std::string` |
| `get_joints()` | 已删除，只用 `get_joint()` |
| `voice_aiui.get_state()` | `get_status()` |
| 面屏 `get_state()` | 已删除，只用 `get_status()` |
| 升降柱 `get_enable()` / `set_enable()` | 已删除 |
| `robot.teleop()` | 已删除。改用 [`robot.skills().joystick_teleop()`](../../reference/skills/joystick_teleop.md) / [`robot.skills().vr_teleop()`](../../reference/skills/vr_teleop.md)。说明见 [teleop](../../reference/teleop.md) |
| `frame_align` 的 `get_views()` | `list_sources()` |
| `robot.align()` / `get_snapshot` | `robot.skills().frame_align().capture("", false)` |
| 升降柱 `set_height_zero()` | 已删除 |

## 技能投影

两套 SDK 的帧对齐均返回 `AlignedBundle`。

## 安装与发布

| 方面 | Python | C++ |
|------|--------|-----|
| 安装包 | wheel `fabot-sdk` | zip `fabot-sdk-cpp_<版本>_<架构>.zip` |
| 装在哪 | 你的 Python 环境 | 安装前缀（默认 `/usr/local`） |
| 集成方式 | `import fabot` | `find_package(fabot_sdk)` + `fabot_sdk::fabot_sdk` |
| 随机器人系统分发 | 是（`fabot sdk` 管理） | **否** |
| 卸载 | `pip uninstall fabot-sdk` | `fabot_sdk_uninstall.sh`（按安装清单） |

C++ 发行包不进入 `.fpkg`，也没有 `fabot sdk` 子命令。见 [安装 C++ SDK](../../getting-started/install.md)。

## 其它细节

- **`get_config` 无超时参数**：C++ 的 Proxy `get_config()` / `set_config()` 不接受超时，内部用 `resolve_timeout`。
- **`apply_config` 默认 10 秒**：`configuration().apply_config()` 走 `config_apply_timeout`，比普通命令长。
- **`read_only` 无效果**：`CallOptions::read_only` 当前在服务端没有行为。
- **`preferred_labels` 无效果**：`ResolveConstraints` 里的 `preferred_labels` 当前服务端不处理。

## 相关

- [C++ API 参考总览](../../index.md)
- [核心类型](../basics/commands-operations.md)：C++ 的 Result / Operation / Channel 模型
- [坐标系](../../reference/frames.md)：三个缺口的细节与替代写法
- [Mock](./mock.md)：通道注入
