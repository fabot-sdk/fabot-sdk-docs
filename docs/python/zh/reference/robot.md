---
title: Robot 入口
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Robot 入口

`Robot` 是 Python SDK 的统一入口：建立连接、按槽位暴露能力 Proxy、聚合整机急停 / 状态 / 故障，并给出日志、指标、事件、坐标系、配置、服务、技能、策略、模型、帧对齐与场景库的入口。连接的生命周期与选项见 [连接与 Robot 入口](../usage/basics/connection.md)。

## connect

`connect` / `from_endpoint` / `from_config` 建立连接；`close()` 或 `with` 上下文关闭。

```python
Robot.connect(host: str | None = None, port: int = 7557, options: ClientOptions | None = None, *, config: ClientConfig | None = None, wait_ready: bool = False, prefer_shm: bool = True) -> Robot
Robot.from_endpoint(ip: str, port: int, options: ClientOptions | None = None) -> Robot
Robot.from_config(config: ClientConfig | None = None, options: ClientOptions | None = None) -> Robot
Robot.from_backend(backend, options: ClientOptions | None = None) -> Robot
Robot.mock() -> MockRobot
Robot.connect(host: str | None = None, port: int = 7557, options: ClientOptions | None = None, *, config: ClientConfig | None = None, wait_ready: bool = False, mock_slots: Sequence[str], prefer_shm: bool = True) -> MockRobot
Robot.from_endpoint(ip: str, port: int, options: ClientOptions | None = None, *, mock_slots: Sequence[str]) -> MockRobot
Robot.from_config(config: ClientConfig | None = None, options: ClientOptions | None = None, *, mock_slots: Sequence[str]) -> MockRobot
Robot.from_backend(backend, options: ClientOptions | None = None, *, mock_slots: Sequence[str]) -> MockRobot
robot.is_mock_slot(slot_id: str) -> bool
robot.close() -> None
```

**参数**

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `host` | `str \| None` | `None` | 控制面地址；`None` 表示按配置缺省发现端点（本机使用时直接省略） |
| `port` | `int` | `7557` | 控制面端口 |
| `options` | `ClientOptions` | `None` | 超时与缓存选项，见下表 |
| `config` | `ClientConfig` | `None` | 客户端标识与传输选项，见下表；与 `host` 互斥 |
| `wait_ready` | `bool` | `False` | 为 `True` 时在返回前顺带调用 `wait_ready()` |
| `prefer_shm` | `bool` | `True` | 仅关键字。为 `True` 时优先走本机共享内存，失败再回退到端点或配置 |
| `mock_slots` | `Sequence[str]` | 省略 | 仅关键字。非空时这些槽位走本地 Mock，工厂方法返回 `MockRobot` |

`connect` 同时传 `host` 与 `config` 会抛 `TypeError`。`from_endpoint` 是显式端点写法；`from_backend` 接入自定义传输后端（高级用法）；`mock()` 返回无需真实机器人的 `MockRobot`，见 [Mock 测试](../examples/mock.md)。SDK 与机器人控制面在同一台主机上时，`Robot.connect()` 不传地址即可，按默认配置自动发现端点。

`ClientConfig`（客户端标识与传输）：

| 字段 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `client_id` | `str` | `"fabot_sdk"` | 客户端标识 |
| `zenoh_config_file` | `str` | `""` | 自定义传输配置文件路径 |
| `auth_token` | `bytes` | `b""` | 认证令牌 |

`ClientOptions`（超时与缓存）：

| 字段 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `resolve_timeout_ms` | `int` | `1000` | 槽位解析超时（毫秒），也是 `wait_ready` 单槽位等待上限 |
| `command_timeout_ms` | `int` | `3000` | Command 默认超时（毫秒） |
| `resolve_cache_ttl_ms` | `int` | `30000` | 解析缓存有效期（毫秒） |
| `resolve_cache_capacity` | `int` | `256` | 解析缓存容量 |
| `completion_executor` | — | `None` | 异步回调的完成执行器 |
| `channel_renew_threads` | `int` | `2` | 通道续租工作线程数（全客户端共享） |
| `preview_host` | `str` | `""` | 由 `from_endpoint` 记录的路由器主机，用于改写回环预览地址 |

工厂方法阻塞至连接建立，失败抛 `FabotError`；不得在事件回调（SDK I/O 线程）中调用，否则抛 `ClientThreadError`。`close()` 关闭全部订阅与连接；`with` 上下文退出时自动 `close()`。

```python
from fabot import Robot

# 本机使用：不传地址，按默认配置自动发现
with Robot.connect() as robot:
    robot.wait_ready()
    print(robot.sdk_version, robot.info().system_version)

# 显式端点：本机回环地址 + 控制面端口
robot = Robot.connect("127.0.0.1", 7557)
```

### 按槽位混用真机与 Mock

`mock_slots` 是 `connect` / `from_endpoint` / `from_config` / `from_backend` 的仅关键字参数。传入非空的槽位 id 序列时，这些工厂方法返回 `MockRobot`。省略该参数，或传入空序列，返回 `Robot`。

列出的槽位只走本地 Mock 回调。其余槽位、技能、服务和整机查询（如 `info()`）仍走这条真机连接。返回的 `MockRobot` 上，23 个槽位属性都是对应的 Mock proxy；只有列出的槽位接受 `on_*`。`is_mock_slot(slot_id)` 对列出的槽位返回 `True`，对其余 id（含未知 id）返回 `False`。

槽位 id 必须是 23 个槽位之一，否则抛 `ValueError`（`unknown mock slot: ...`）。把一个字符串传给 `mock_slots` 也会抛 `ValueError`（`mock_slots must be a sequence of slot IDs`）。

列出的槽位要先注册 `on_<方法>` 钩子再调用。尚未注册时，这次调用失败，类别是 `NotFound`，消息含 `is not stubbed`。`Robot.mock()` 里尚未注册的钩子仍返回默认空壳。在未列出的槽位上注册钩子会抛 `ValueError`（`<slot_id> is not a mock slot`）。真机连接断开之后，已列出的槽位仍由本地钩子应答。`close()` 关闭真机连接，并取消这些槽位上仍在进行的 Mock Operation。

```python
with Robot.connect("127.0.0.1", mock_slots=["right_gripper"]) as robot:
    print(robot.is_mock_slot("right_gripper"))   # True
    robot.right_gripper.on_get_opening = lambda: 0.25
    print(robot.right_gripper.get_opening())     # 0.25，本地钩子
    print(robot.left_gripper.get_opening())      # 真机
```

钩子写法见 [Mock 测试](../usage/testing/mock.md)。

## wait_ready

`wait_ready(slots=None)` 阻塞等待指定槽位（默认全部）可用。

```python
wait_ready(slots: Sequence[str] | None = None) -> None
```

**参数**

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `slots` | `Sequence[str]` | `None` | 要等待的槽位 id；`None` 表示全部 23 个槽位 |

语义：读取当前槽位配置，对每个**已启用、必需（`essential`）且已绑定 adapter** 的目标槽位阻塞解析句柄；未绑定、被禁用或非必需的槽位直接跳过。单槽位解析超时由 `ClientOptions.resolve_timeout_ms` 控制，解析失败抛异常。

```python
robot.wait_ready()                       # 全部已绑定槽位
robot.wait_ready(["left_arm", "io"])     # 只等指定槽位
```

## slots

能力以只读属性按槽位暴露，共 23 个槽位；`robot.slots` 返回 `dict[str, object]` 形式的全部槽位 Proxy。

| 槽位属性 | 能力 id | 文档 |
|----------|---------|------|
| `body` | `body` | [躯干 Body](./body.md) |
| `left_arm` / `right_arm` | `arm` | [机械臂 Arm](./arm.md) |
| `left_hand` / `right_hand` | `hand` | [灵巧手 Hand](./hand.md) |
| `left_gripper` / `right_gripper` | `gripper` | [夹爪 Gripper](./gripper.md) |
| `head` | `head` | [头部 Head](./head.md) |
| `chassis` | `chassis` | [底盘 Chassis](./chassis.md) |
| `power_1` / `power_2` | `power` | [电源 Power](./power.md) |
| `io` | `io` | [IO](./io.md) |
| `motion` | `motion` | [运动 Motion](./motion.md) |
| `arms` | `arms` | [双臂 Arms](./arms.md) |
| `head_camera` / `chest_camera` / `waist_camera` | `camera` | [相机 Camera](./camera.md) |
| `left_wrist_camera` / `right_wrist_camera` | `camera` | [相机 Camera](./camera.md) |
| `screen` | `screen` | [面屏 Screen](./screen.md) |
| `light` | `light` | [灯效 Light](./light.md) |
| `voice` | `voice` | [语音 Voice](./voice.md) |
| `lift` | `lift` | [升降柱 Lift](./lift.md) |

所有槽位 Proxy 的公共成员：

| 成员 | 说明 |
|------|------|
| `slot_id` | 槽位 id |
| `handle` | 槽位句柄 `SlotHandle`（惰性解析，解析失败抛异常） |
| `events` | 该槽位的类型化事件入口 |
| `health()` | 当前健康度 `SlotHealth` |
| `lifecycle()` | `CapabilityLifecycleSnapshot`（`lifecycle` / `health` / `pbit_completed` / `source_instance_id`） |
| `faults()` | 该槽位当前故障袋 `Faults` |
| `self_check(...)` | 主动执行该槽位自检，返回 `SelfCheckReport`；会写入故障锁存，见 [自检](../usage/diagnostics/self-check.md) |
| `ping(...)` | 运行库往返时延探测，返回 `PingReport` |
| `has_adapter` | 槽位是否已绑定 adapter（只读属性） |
| `as_adapter(adapter_type)` | 转为 `fabot.adapters` 下的强类型 adapter 视图 |
| `get_config()` / `set_config()` / `edit_config()` | 该槽位 adapter 配置域读写，见 [配置管理](../examples/configuration.md) |

槽位未绑定 adapter 时，能力方法本身仍会下发（平台侧返回失败或超时），`as_adapter()` 与 `get_config()` 则会抛 `AdapterUnbound`（属 `NotFound`）；用 `has_adapter` 先判断。`as_adapter` 要求 `adapter_type` 暴露 `ADAPTER_ID`（否则 `TypeError`）；槽位未绑定抛 `AdapterUnbound`，绑定的 adapter 与 `adapter_type` 不符抛 `AdapterMismatch`。

```python
if robot.left_arm.has_adapter:
    print(robot.left_arm.get_joint().positions)

from fabot.adapters import Arm

arm = robot.left_arm.as_adapter(Arm)
```

## estop

`robot.estop` 提供 `engage` / `release` / `status`，三个方法均返回最新的 `EstopState` 快照；`is_asserted` 属性是 `status().asserted` 的便捷写法。

```python
robot.estop.engage(reason: str = "", source: str = "") -> EstopState
robot.estop.release(reason: str = "", source: str = "") -> EstopState
robot.estop.status() -> EstopState
robot.estop.is_asserted -> bool
```

**参数**（`engage` / `release`）

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `reason` | `str` | `""` | 触发 / 解除原因 |
| `source` | `str` | `""` | 来源标识 |

**`EstopState` 字段**

| 字段 | 类型 | 说明 |
|------|------|------|
| `asserted` | `bool` | 急停是否处于触发状态 |
| `revision` | `int` | 状态修订号 |
| `asserted_at_us` / `cleared_at_us` | `int` | 最近触发 / 解除的时间戳（微秒） |
| `reason` | `str` | 触发原因 |
| `source_id` | `str` | 触发来源 id |

`engage` 触发整机急停闩锁，`robot.status().mode` 进入 `RobotMode.Estopped`（`robot.status().is_estopped` 为 `True`）；`release` 解除闩锁。急停变化通过 `robot.events.estop_changed` 推送。恢复步骤：确认现场安全后 `release`，再查 `robot.status()` 确认已脱离 `Estopped`，并通过 `robot.faults()` 检查急停期间记录的故障。

```python
state = robot.estop.engage(reason="safety check")
print(state.asserted, state.reason)

robot.estop.release(reason="check done")
print(robot.estop.status().asserted)
```

## status / faults / info

整机快照是 `status()`：一次查询同时带回运行态和一部分槽位状态袋。故障仍用 `faults()`。机器人系统版本在 `info().system_version`，SDK 版本是属性 `sdk_version`（不是调用）。这些都是主动查询，没有订阅接口，变化走事件。模型见 [状态、故障与生命周期](../usage/data/status-faults.md)。

| 成员 | 返回 | 说明 |
|------|------|------|
| `status()` | `RobotStatus` | 运行态，加上 `slots` 状态袋与 `entries` 原始行 |
| `faults()` | `RobotFaults` | 全部槽位当前故障聚合 |
| `info(*, timeout_ms: int = 0)` | `RobotInfo` | 机器人系统版本、铭牌、物料、接线与模型清单 |
| `sdk_version` | `str` | SDK 自身版本（属性，不要加括号） |

`RobotStatus` 继承 `RobotState`，运行态字段直接在返回值上：

| 字段 | 类型 | 说明 |
|------|------|------|
| `mode` | `RobotMode` | `Unknown` / `Idle` / `Running` / `Estopped` |
| `health` | `HealthState` | `Unknown` / `Normal` / `Degraded` / `Fault` / `Fatal` |
| `root_causes` | `list[DiagnosticReason]` | 健康度不为 `Normal` 时的结构化根因（`code` / `source`）；正常时为空 |
| `domains` | `list[DomainHealth]` | 按域聚合的健康度与根因（`domain` / `health` / `reasons`），按域键排序 |
| `revision` | `int` | 运行态修订号 |
| `timestamp_us` | `int` | 最近一次状态或根因变化的时刻（微秒） |
| `source_instance_id` | `str` | 来源实例 id |
| `slots` | `SlotStatuses` | 已拆开的部分槽位状态袋 |
| `entries` | `list[RobotStatusEntry]` | 快照里的原始槽位行 |

便捷属性：`is_running` / `is_idle` / `is_estopped`（看 `mode`），`is_normal` / `is_degraded` / `is_fault` / `is_fatal`（看 `health`）。运行模式与健康度是两条独立的轴：急停只改变 `mode`，`health` 仍由故障与自检决定。

`SlotStatuses`：`generation` / `revision`，以及可空的类型化状态袋 `power_1` / `power_2` / `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` / `screen` / `voice` / `lift`。只有提供 `status()` 的能力会被拆进这些字段，没有数据时为 `None`。`RobotStatus.revision` 是运行态修订号，`slots.revision` 是状态袋文档的修订号，两者不是同一个数。

`RobotStatusEntry`：`slot_id` / `capability_id` / `status`（`StatusBag | None`）。`entries` 保留快照中的原始行，不限于上面那些已拆开的袋子。

`RobotFaults`：`revision` 加 23 个槽位故障袋字段（`body` / `left_arm` / `right_arm` / `left_hand` / `right_hand` / `left_gripper` / `right_gripper` / `head` / `chassis` / `power_1` / `power_2` / `io` / `motion` / `arms` / `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` / `screen` / `light` / `voice` / `lift`），每袋含 `revision` 与 `records: list[FaultState]`。

`RobotInfo` 字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| `system_version` | `str` | 机器人系统版本 |
| `capabilities` | `dict[str, CapabilityInfo]` | 槽位到能力信息。`CapabilityInfo` 为 `type: str` 与 `identity: dict[str, str]` |
| `nameplate` | `Nameplate \| None` | 铭牌；没有则为 `None` |
| `bom` | `BillOfMaterials \| None` | 物料清单 |
| `wiring` | `Wiring \| None` | 接线 |
| `urdf` | `UrdfInfo \| None` | `path: str \| None` 与 `hash: str` |
| `xacro` | `XacroInfo \| None` | `path: str` |
| `mesh` | `MeshInfo \| None` | `dirs: list[str]` |

`Nameplate` 必有 `version: int`、`id` / `manufacturer` / `model` / `serial`（`str`）；可空字段为 `variant` / `product_version` / `product_name` / `equipment_name` / `hardware_revision` / `batch_id` / `manufactured_on`（`str | None`）、`mass_kg: float | None`、`rated_input: str | None`。`BillOfMaterials` 为 `version: int`、`robot_id: str`、`parts: dict[str, HardwarePart | None]`；`HardwarePart` 的 `part_number` / `manufacturer` / `model` / `serial_number` / `revision` / `lot_number` 均可空。`Wiring` 为 `version: int`、`robot_id: str`、`connections: list[WiringConnection]`。`WiringConnection` 含 `source` / `port` / `type`（`str`）、可空的 `local_ip` / `serial_port` / `interface`，以及 `devices: list[WiringDevice]`。`WiringDevice` 含 `part: str`，以及可空的 `port` / `channel` / `ip`（`str | None`）和 `address: int | None`。

```python
st = robot.status()
print(st.mode.name, st.health.name)
for cause in st.root_causes:
    print(cause.code, cause.source)
if st.slots.power_1 is not None:
    print(st.slots.generation, st.slots.power_1.energy)
if st.slots.screen is not None:
    print(st.slots.screen.activity)

faults = robot.faults()
print(faults.revision, faults.chassis.records)

print(robot.info().system_version, robot.sdk_version)
```

## self_check

整机自检：按机器人规格顺序，对当前**已启用且已绑定 adapter** 的槽位各跑一次槽位自检，汇总为 `RobotSelfCheck`。与只读的 `status()` / `faults()` 不同，它会真的执行检查钩子并写入故障锁存。完整说明见 [自检](../usage/diagnostics/self-check.md)。

```python
self_check(timeout_ms: int = 0, *, timeout: float | None = None) -> RobotSelfCheck
```

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `timeout_ms` | `int` | `0` | 检查钩子预算（毫秒）；`0` 用平台默认。负数或超过 `25000` 抛 `ValueError` |
| `timeout` | `float \| None` | `None` | 同上，单位秒；非 `None` 时覆盖 `timeout_ms` |

`timeout_ms` 是**钩子预算**而非整条 RPC 的总时长：`0` 时 RPC 等 10 秒，正值 `n` 时 RPC 等 `n + 5000` 毫秒。

`RobotSelfCheck`：

| 字段 | 类型 | 说明 |
|------|------|------|
| `overall` | `SelfCheckVerdict` | 汇总判定 |
| `slots` | `list[SlotSelfCheck]` | 每个参与槽位一条，按规格顺序 |
| `duration_ms` | `int` | 整轮耗时（毫秒） |

`SlotSelfCheck`：`slot_id` / `report`（`SelfCheckReport \| None`，RPC 失败时为 `None`）/ `error`（RPC 失败原因）。

汇总规则：一个槽都没跑为 `Skip`；任一槽位 RPC 报错或其 `report.overall` 既非 `Pass` 也非 `Skip` 为 `Fail`；其余为 `Pass`。单个槽位失败不打断后面的槽位。技能与服务不参与。

参与范围与 `wait_ready()` 不同：这里不要求槽位是 `essential`，只看是否已启用且已绑定 adapter。

```python
summary = robot.self_check()
print(summary.overall.name, summary.duration_ms)
for slot in summary.slots:
    if slot.error:
        print(slot.slot_id, "失败:", slot.error)
    else:
        print(slot.slot_id, slot.report.overall.name)
```

## events

`robot.events` 订阅整机事件，也可以向事件总线发布自定义事件。

```python
robot.events.subscribe(callback, *, name: str | None = None, slot: str | None = None, on_error=None) -> SubscriptionToken
robot.events.emit(event_or_name, payload=None, *, level=..., attrs=None, slot: str = "", capability_id: str = "", code: int = 0, duration_ms: int = 0, trace_id: str = "", ts_us: int = 0) -> None
```

**参数**（`subscribe`）

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `callback` | `Callable[[Event], None]` | （必填） | 收到原始 `Event`，用事件类型的 `matches()` / `from_event()` 解码 |
| `name` | `str` | `None` | 只收该事件名 |
| `slot` | `str` | `None` | 只收该槽位的事件 |
| `on_error` | — | `None` | 投递错误回调，不传则在回调线程抛出 |

类型化入口（各自只推送一种事件）：

| 入口 | 事件类型 | payload |
|------|----------|---------|
| `estop_changed` | `EstopChangedEvent` | `estop`：`EstopState` |
| `robot_state_changed` | `RobotStateChangedEvent` | `robot_state`：`RobotState` |
| `registry_changed` | `RegistryChangedEvent` | `registry`：`RegistryEvent`（`registry_revision` / `capability_id`） |
| `config_changed` | `ConfigChangedEvent` | `config`：`ConfigState` |
| `service_state_changed` | `ServiceStateChangedEvent` | `service_state`：`ServiceState`（`is_running` / `is_ready` 便捷属性） |
| `faults_changed` | `FaultsChangedEvent` | `faults`：`RobotFaults`（按槽位组织的类型化故障袋） |
| `reset_pressed` | `ResetPressedEvent` | `reset_pressed`：`ResetPressed`（`chip: str` / `line: int`）。整机复位按钮长按，事件名 `fabot.reset.pressed` |
| `sdk_connected` | `SdkConnectedEvent` | `sdk_connected`：`SdkConnected`。事件名 `fabot.sdk.connected` |
| `sdk_disconnected` | `SdkDisconnectedEvent` | `sdk_disconnected`：`SdkDisconnected`。事件名 `fabot.sdk.disconnected` |

每个事件都带 `EventHeader`（`name` / `slot_id` / `capability_id` / `sequence` / `timestamp_us` / `trace_id` / `node_id`）。订阅均返回 `SubscriptionToken`，用 `token.close()` 退订；`robot.close()` 统一关闭全部订阅。回调在 SDK I/O 线程执行，须保持轻量、禁止调用阻塞 API。

```python
def on_estop(event):
    print(event.header.timestamp_us, event.estop.asserted, event.estop.reason)

token = robot.events.estop_changed.subscribe(on_estop)
# ...
token.close()
```

注意 `faults_changed` 的 payload 与 `faults()` 不同：事件里是按槽位组织的 `RobotFaults`，而原始总线上是扁平的 `RobotFaultSnapshot`。见 [事件与数据通道](../usage/data/events-channels.md)。

`SdkConnected` 带有 `SdkIdentity` 的身份字段，另有 `manager_instance_id: str` 与 `revision: int`。`SdkDisconnected` 继承这些字段，再加 `reason: str`、`last_seen_at_us: int`、`duration_ms: int`。身份字段与 `sdk_sessions()` 返回的会话行相同，见下文 [manager](#manager)。`SdkConnectedEvent` / `SdkDisconnectedEvent` 从 `fabot.core` 导入。

## logs

`robot.logs` 订阅实时结构化日志，并可上报自定义日志与冻结快照。历史日志在观测采集服务上。

```python
robot.logs.subscribe(callback, min_level: LogLevel = LogLevel.Info, *, slot: str | None = None, on_error=None) -> SubscriptionToken
robot.logs.emit(log, *, level: LogLevel = LogLevel.Info, action: str = "custom", component: str = "", slot: str = "", attrs=None, trace_id: str = "", unit: str = "", domain: str = "", module: str = "", source: str = "", code: int = 0, ts_us: int = 0) -> None
robot.logs.debug(message: str, **kwargs) -> None
robot.logs.info(message: str, **kwargs) -> None
robot.logs.warn(message: str, **kwargs) -> None
robot.logs.error(message: str, **kwargs) -> None
robot.logs.freeze(reason: str = "", *, code: int = 0, source: str = "", attrs=None) -> None
```

| 成员 | 说明 |
|------|------|
| `subscribe(...)` | 实时日志流。`min_level` 取 `LogLevel.Debug` / `Info` / `Warn` / `Error`，默认 `Info`；`slot` 只收该槽位；`on_error` 是投递错误回调 |
| `emit(...)` | 上报一条或一批 `LogRecord`，也可直接传字符串；`debug` / `info` / `warn` / `error` 是便捷包装 |
| `freeze(...)` | 请求观测侧冻结飞行记录器快照。`reason` / `code` / `source` / `attrs` 写入冻结请求 |

历史日志不在 `robot.logs` 上，改为 `robot.services.obs_collector.query_logs(*, unit: str = "", slot: str = "", min_level: str = "", limit: int = 200, timeout_ms: int = 10000) -> list[LogRecord]`。`min_level` 是字符串，空串表示不按级别过滤。返回记录的字段是采集器对象上的驼峰名（`tsUs` / `traceId` / `message` / `code`），与 `subscribe` 回调里的 `LogRecord` 数据类不同。见 [日志、指标与可观测性](../usage/diagnostics/observability.md)。

`LogRecord` 主要字段：`ts_us` / `level` / `component` / `action` / `message` / `trace_id` / `node_id` / `instance_id` / `capability_id` / `method` / `operation_id` / `channel_id` / `error_category` / `attrs` / `identity`（`unit` / `domain` / `module` / `source`）/ `code` / `src` / `seq` / `is_raw`。

```python
from fabot.core import LogLevel

token = robot.logs.subscribe(lambda r: print(r.level, r.message), min_level=LogLevel.Warn)
robot.logs.info("application started", component="app", domain="integration")
recent = robot.services.obs_collector.query_logs(limit=50)
token.close()
```

## metrics

`robot.metrics` 订阅指标、读取 SDK 自身指标，并上报自定义指标。

```python
robot.metrics.subscribe(callback, *, name=None, unit=None, on_error=None) -> SubscriptionToken
robot.metrics.snapshot() -> SdkMetricSnapshot
robot.metrics.records() -> list[MetricRecord]
robot.metrics.emit(metric, value=None, *, metric_type=..., labels=None, unit=..., domain=..., module=..., source=..., ts_us=..., start_ts_us=...) -> None
robot.metrics.gauge(name: str, value, **kwargs) -> None
robot.metrics.counter(name: str, value, *, start_ts_us: int = 0, **kwargs) -> None
robot.metrics.histogram(name: str, *, count=..., sum=..., minimum=..., maximum=..., bounds=..., counts=..., samples=None, start_ts_us=..., **kwargs) -> None
```

| 成员 | 说明 |
|------|------|
| `subscribe(...)` | 指标流，`name` / `unit` 过滤 |
| `snapshot()` | SDK 自身计数的快照（连接、解析、命令、订阅、日志等） |
| `records()` | 把同一份计数导出为 `MetricRecord` 列表，便于上报 |
| `gauge` / `counter` / `histogram` | 上报三种指标；`histogram` 可直接给样本列表，由 SDK 计算分桶 |

`SdkMetricSnapshot` 字段：`connected` / `resolve_success` / `resolve_failure` / `resolve_cache_hits` / `command_success` / `command_failure` / `command_errors`（按错误分类计数）/ `channel_subscriptions` / `log_counts`（按级别计数）/ `log_records_dropped` / `ts_us` / `start_ts_us`。其中 `connected` 是当前读数（gauge），其余是进程启动以来的累计值（counter）。

```python
robot.metrics.gauge("app.queue.depth", 3, unit="count")
robot.metrics.counter("app.jobs.done", 1)
robot.metrics.histogram("app.job.ms", samples=[12.0, 18.5, 41.0], unit="ms")

snap = robot.metrics.snapshot()
print(snap.connected, snap.command_success, snap.command_errors)
```

## frames

`robot.frames` 返回 `FrameSystem`：在进程内做坐标系查询与变换，数据来自机器人发布的共享内存坐标树，不依赖 ROS。

```python
robot.frames.lookup(target: str, source: str, stamp_ns: int = 0) -> Transform3d
robot.frames.can_transform(target: str, source: str, stamp_ns: int = 0) -> bool
robot.frames.wait_for_transform(target: str, source: str, timeout: float = 1.0, *, timeout_s: float | None = None) -> Transform3d
robot.frames.list_frames() -> list[str]
robot.frames.transform(entity, target_frame: str, child_frame: str = "")
robot.frames.transform_pose(pose, target_frame, *, end_frame="", current_end_frame="", stamp_ns=0)
robot.frames.transform_points(points, target_frame: str, source_frame: str, stamp_ns: int = 0)
robot.frames.set_frame(parent: str, child: str, transform, authority: int = 3, persist: bool = False) -> None
robot.frames.set_tool(side: str, parent: str, tool: str, transform) -> None
robot.frames.scoped_frame(parent: str, child: str, transform, authority: int = 4)
robot.frames.to_mermaid() -> str
```

**参数**（`lookup` / `can_transform`）

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `target` | `str` | （必填） | 目标坐标系名 |
| `source` | `str` | （必填） | 源坐标系名 |
| `stamp_ns` | `int` | `0` | 查询时刻（纳秒）；`0` 表示最新 |

坐标系名的语法是 `^[a-z][a-z0-9_]*(/[a-z][a-z0-9_]*)*$`，长度 1–127。查询失败抛 `FrameError` 的子类：`FrameNotFoundError`（名字未知）、`FrameConnectivityError`（两棵树不连通）、`FrameCycleError`、`FrameAuthorityError`、`InvalidFrameNameError`、`FrameTimeoutError` 等。

常用坐标系常量在 `fabot.frames.Frame`：`BASE_LINK` / `BASE_FOOTPRINT` / `ARM_BASE` / `ODOM` / `MAP` / `LEFT_EEF` / `RIGHT_EEF` / `HEAD_EEF`。

```python
from fabot.frames import Frame, Transform3d

tf = robot.frames.wait_for_transform(Frame.BASE_LINK, "head_camera_color_optical")
print(tf.target_frame, tf.source_frame, tf.position, tf.euler_rpy)

pose_in_map = robot.frames.transform(robot.left_arm.get_pose(), Frame.MAP)
points = robot.frames.transform_points([[0.0, 0.0, 1.0]], "base_link", "map")
print(robot.frames.to_mermaid())
```

完整的代数（`Transform3d` 的复合、逆、插值、作用于点 / 向量 / 速度 / 力）、`TransformBuffer` 与 `FrameSystem` 的缓存语义见 [坐标系与变换](./frames.md)，变换矩阵与相机反投影的辅助函数见 [坐标系 API](./frames.md)。

## configuration / connection / services / skills

其余整机入口：

| 入口 | 说明 |
|------|------|
| `robot.configuration` | 整机配置读写（`get()` / `apply()`），CAS 提交，见 [配置管理](../examples/configuration.md)；运控设置与相机 launch 文件见下文 |
| `robot.connection` | 连接状态查询与订阅（`is_connected()` / `connected` / `subscribe()`） |
| `robot.services` | 平台服务句柄（含 `obs_collector` / `urdf` / `xrt`），见 [平台服务管理](../usage/configuration/services.md)；接口见 [平台服务概览](./services/index.md) |
| `robot.environments` | 运行环境配置（目前只有 `ros2`），只读写配置，见 [平台服务管理](../usage/configuration/services.md)；接口见 [运行环境配置](./services/ros2_environment.md) |
| `robot.strategies` | 策略入口，当前为 `recovery_strategy`，见 [平台服务概览](./services/index.md) |
| `robot.skills` | 技能句柄（`camera_sync` / `frame_align` / `voice_aiui` / `joystick_teleop` / `vr_teleop` / `dataset_record`），见 [技能与扩展](../usage/configuration/skills.md)；接口见 [技能概览](./skills/index.md) |
| `robot.urdf` | 按需加载当前机器人模型，见下文 |
| `robot.align` | 帧对齐会话，见下文 |
| `robot.scenarios` | 场景库与部署预览，见下文 |
| `robot.manager` | 监督单元状态与控制，见下文 |

### 运控设置与相机 launch 文件

`robot.configuration.motion` 与 `robot.configuration.camera` 是整机配置入口上的运控设置和相机 launch 文件查询。这两个对象直接持有主机服务上的对应方法，调用哪一边都是同一次主机调用：

| 配置入口 | 主机服务上的同一方法 |
|----------|----------------------|
| `configuration.motion.plan` | `services.host.motion_plan` |
| `configuration.motion.settings` | `services.host.motion_settings` |
| `configuration.motion.stage` | `services.host.motion_stage` |
| `configuration.motion.apply` | `services.host.motion_apply` |
| `configuration.camera.orbbec_launch_files` | `services.host.orbbec_launch_files` |

运控侧停着时也可以经这里准备并提交运控设置。相机入口用来在绑定相机槽位之前列出 Orbbec launch 文件。

```python
robot.configuration.motion.plan(*, timeout_ms: int = 5000) -> HostMotionPlan
robot.configuration.motion.settings(*, timeout_ms: int = 5000) -> HostMotionSettings
robot.configuration.motion.stage(*, manager_instance_id: str, revision: int, fields: list[HostMotionField], stage_id: str = "", profile_json: str = "", timeout_ms: int = 10000) -> HostMotionSettings
robot.configuration.motion.apply(*, manager_instance_id: str, revision: int, stage_id: str, timeout_ms: int = 20000) -> HostMotionApplied
robot.configuration.camera.orbbec_launch_files(*, timeout_ms: int = 5000) -> list[HostOrbbecLaunchFile]
```

`plan` 只读当前计划。`settings` 读暂存，`stage` 写入暂存，`apply` 按暂存 id 提交。参数、默认超时和 `HostMotion*` 字段与主机服务相同，见 [主机服务](./services/host.md)。`HostOrbbecLaunchFile` 有 `path` 与 `cameraName`，两者都可能是 `None`。

## ping / freeze

`ping` 探测运行库往返时延，`freeze` 请求观测侧冻结飞行记录器；`logs.freeze()` 是同一能力的便捷入口。

```python
robot.ping(payload: bytes = b"", count: int = 1, timeout_ms: int = 1000, *, timeout: float | None = None) -> PingReport
robot.freeze(reason: str = "", *, code: int = 0, source: str = "", attrs=None) -> None
```

**参数**（`ping`）

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `payload` | `bytes` | `b""` | 载荷字节，用于测大包时延 |
| `count` | `int` | `1` | 采样次数 |
| `timeout_ms` | `int` | `1000` | 单次探测超时（毫秒）；`timeout` 为同义的秒制写法 |

`PingReport` 给出 `samples`（每条的 `sequence` / `rtt_us` / `handler_us` / `shm_read_us` / `byte_count` / `probe` / `result_schema` / `result`）与汇总 `min_us` / `max_us` / `mean_us` / `p50_us` / `p99_us`。槽位 Proxy 上也有同名 `ping`，只测该槽位。

`PingReport` / `PingSample` 不在 `fabot.core` 的导出列表里，需要类型注解时从 `fabot.core.types` 导入：

```python
from fabot.core.types import PingReport
```

## strategies

`robot.strategies` 是策略入口。当前公开的策略是属性 `robot.strategies.recovery_strategy`（`RecoveryStrategy`）。这里只给出访问方式，部署与管理见 [平台服务概览](./services/index.md)。

## urdf

`robot.urdf` 返回 `UrdfClient`，按需加载当前机器人的模型。`load()` 取回 XML 与资源索引，网格等资源在读取或导出时才传输。

```python
model = robot.urdf.load()                 # -> UrdfModel
text = model.xml                           # 属性，URDF XML 文本
blob = model.read_asset("assets/link.stl")
written = model.export_to("/tmp/robot-urdf")  # -> Path，指向写出的 robot.urdf
```

`export_to(path)` 把可搬移的模型写进一个新建或空白目录，目标已存在且非空目录时抛 `FileExistsError`。模型上还有 `hash`（XML 摘要）和 `asset_paths`（资源 URI 到路径）。清单与按偏移读取资源也可以走 `robot.services.urdf` 的 `get_manifest()` / `read_resource()`，见 [URDF 服务](./services/urdf.md)。

## align

`robot.align` 返回 `AlignSession`，是帧对齐会话。视图语义与成员布局见 [帧对齐](./skills/frame_align.md)，这里只列入口上的主要方法。

| 方法 | 说明 |
|------|------|
| `views(*, refresh: bool = False) -> list[AlignViewRecipe]` | 视图配方 |
| `capture(view_id: str = "", *, wait_for_fresh: bool = True, allow_stale_on_timeout: bool = False, timeout_ms: int = 2000, max_age_ms: int = 0, include_tensors: bool = True, max_image_width: int = 0, max_tensor_bytes: int = 0) -> AlignedBundle` | 取一帧对齐结果 |
| `bundles(view_id: str = "", *, period_ms: int = 30) -> AlignBundleSubscription` | 连续对齐输出，可作上下文管理器 |
| `read_stream(slot: str, stream: str) -> tuple[int, Any, int]` | 一次读取，返回 `(status, sample, stamp_ns)` |
| `wait_anchor(slot: str, timeout: float \| None = 5.0, stream: str = "color") -> bool` | 阻塞到该槽位发布新的锚点帧；`timeout` 单位是秒 |
| `snapshot(view_id: str = "", *, max_tensor_bytes: int = 0, max_image_width: int = 0) -> AlignedBundle` | 预览一帧 |
| `diagnostics(view_id: str = "")` | 读取技能侧诊断 |
| `reset_diagnostics(view_id: str = "")` | 清掉技能侧诊断 |

旧名 `capture_aligned` / `get_snapshot` 已不在会话上。技能侧对应改名见 [帧对齐](./skills/frame_align.md)。

## scenarios

`robot.scenarios` 是场景库入口，公开方法都返回 `dict`。Mock 连接（`Robot.mock()`，或带非空 `mock_slots` 的连接）调用这些方法会抛 `ValueError`（`scenarios require a non-mock connection`）。

```python
robot.scenarios.list(*, timeout_ms: int = 0) -> dict
robot.scenarios.inventory(*, timeout_ms: int = 0) -> dict
robot.scenarios.module_config(key: str, adapter: str = "", *, timeout_ms: int = 0) -> dict
robot.scenarios.catalog(*, timeout_ms: int = 0) -> dict
robot.scenarios.current(*, timeout_ms: int = 0) -> dict
robot.scenarios.get_template(id: str, *, timeout_ms: int = 0) -> dict
robot.scenarios.create_from_template(id: str, name: str, *, timeout_ms: int = 0) -> dict
robot.scenarios.get(scene: Mapping[str, Any], *, timeout_ms: int = 0) -> dict
robot.scenarios.save(scene: Mapping[str, Any], *, timeout_ms: int = 0) -> dict
robot.scenarios.delete(scene: Mapping[str, Any], *, timeout_ms: int = 0) -> dict
robot.scenarios.preview(scene: Mapping[str, Any], *, timeout_ms: int = 0) -> dict
robot.scenarios.preview_system(current: Mapping[str, Any], values: Mapping[str, str], *, modules: Mapping[str, Any] | None = None, immediate: bool = False, timeout_ms: int = 0) -> dict
robot.scenarios.preview_restore(*, timeout_ms: int = 0) -> dict
robot.scenarios.apply(plan: Mapping[str, Any], request_id: str, *, confirm_empty: bool = False, timeout_ms: int = 0) -> dict
robot.scenarios.result(request_id: str, *, timeout_ms: int = 0) -> dict
```

| 方法 | 说明 |
|------|------|
| `list` | 场景库清单 |
| `inventory` | 当前模块与可选项 |
| `module_config` | 某个模块键的配置；`adapter` 可空 |
| `catalog` | 开关、字段、特性与依赖目录 |
| `current` | 当前部署状态 |
| `get_template` / `create_from_template` | 读模板，或按模板建场景 |
| `get` / `save` / `delete` | 按 `id` + `version` 读、写、删场景。新建时 `save` 用 `id=''` 且 `version=0` |
| `preview` / `preview_system` / `preview_restore` | 预览场景部署、直接改系统、或恢复 |
| `apply` | 确认一份预览计划。`plan` 有冲突或阻塞、或 `request_id` 为空时抛 `ValueError` |
| `result` | 按 `request_id` 取回执 |

`get` / `delete` / `preview` 的 `scene` 至少要有 `id` 与 `version`。`save` 还要 `name` 与 `values`。`preview_system` 省略 `modules` 时保留当前部署成员。`apply` 在计划要求清空全部受管模块时，须再传 `confirm_empty=True`。

## manager

`robot.manager` 用来查询监督单元状态，并对该单元或整机部署做启停。这是监督单元控制面，集成时通常先读状态。

```python
robot.manager.snapshot(*, timeout_ms: int = 0) -> ManagerSnapshot
robot.manager.sdk_sessions(*, timeout_ms: int = 0) -> SdkSessions
robot.manager.status(unit_id: str) -> ManagerUnitState
robot.manager.start(unit_id: str) -> None
robot.manager.stop(unit_id: str) -> None
robot.manager.restart(unit_id: str) -> None
robot.manager.start(*, request_id: str = "", timeout_ms: int = 0) -> dict
robot.manager.stop(*, request_id: str = "", timeout_ms: int = 0) -> dict
robot.manager.restart(*, request_id: str = "", timeout_ms: int = 0) -> dict
robot.manager.reload(unit_id: str) -> None
robot.manager.reprobe(unit_id: str) -> bool
robot.manager.runtime(*, timeout_ms: int = 0) -> dict
robot.manager.apply_and_start(plan: Mapping, request_id: str, *, confirm_empty: bool = False, timeout_ms: int = 0) -> dict
robot.manager.result(request_id: str, *, timeout_ms: int = 0) -> dict
```

带 `unit_id` 的 `start` / `stop` / `restart` 控制单个监督单元，返回 `None`。不传 `unit_id`、只传关键字时，控制整机部署并返回回执 `dict`。`apply_and_start` 要求 `plan` 是场景预览（有 `scene`，且不是 restore / system 编辑）。

`ManagerSnapshot`：`manager_instance_id: str`、`estop_asserted: bool`、`estop_revision: int`、`active_estop_sources: int`、`registered_nodes: int`、`registered_instances: int`、`pending_nodes: int`。`ManagerUnitState`：`observed: str`、`desired_running: bool`、`pid: int`。`reprobe` 返回该单元当前是否 ready。

`sdk_sessions` 读取当前在线的 SDK 会话。`timeout_ms` 为 `0` 时使用 `ClientOptions.resolve_timeout_ms`（默认 1000 ms）。这是阻塞调用，不能在事件回调线程里调用，否则抛 `ClientThreadError`。机器人系统不支持会话查询时抛 `FabotError`。`SdkSessions` 与 `SdkSession` 从 `fabot.core` 导入。

| 字段 | 类型 | 说明 |
|------|------|------|
| `manager_instance_id` | `str` | 管理器实例 |
| `revision` | `int` | 修订号 |
| `sampled_at_us` | `int` | 采样时间，微秒 |
| `capacity` | `int` | 会话表容量 |
| `sessions` | `list[SdkSession]` | 当前会话 |
| `self_session_id` | `str \| None` | 本客户端的 `session_id`；列表里没有本客户端时为 `None` |

`SdkSession` 在身份字段之外还有 `client_ip: str | None`、`last_seen_at_us: int`、`lease_remaining_ms: int`。身份字段是 `client_instance_id`、`client_id`、`sdk_version`、`sdk_language`、`runtime`、`client_type`、`app_name`、`app_version`、`transport`、`ip_source`、`endpoint`、`session_id`、`connected_at_us`。`app_name` 与 `app_version` 可能为 `None`。`sdk_language`、`runtime`、`client_type`、`transport`、`ip_source` 是小写名称。`self_session_id` 取 `client_instance_id` 与本客户端相同的那一行。

## 观测存储

观测存储快照在观测采集服务上，不在 `Robot` 的独立入口：

```python
robot.services.obs_collector.get_store(*, timeout_ms: int = 10000) -> ObsStore
```

字段见 [日志、指标与可观测性](../usage/diagnostics/observability.md) 的「观测存储」一节，配额与保留见 [观测采集 ObsCollector](./services/obs_collector.md)。

## environments

`robot.environments` 读写运行环境配置，目前只有 `ros2`（`Ros2EnvironmentHandle`：`get_config()` / `set_config()` / `edit_config()`）。它与 `robot.services.ros2` 的区别见 [平台服务管理](../usage/configuration/services.md)。
