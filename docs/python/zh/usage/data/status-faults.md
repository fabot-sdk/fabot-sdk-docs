---
title: 状态、故障与生命周期
status: draft
owner: fabot-core
updated: 2026-12-24
---

# 状态、故障与生命周期

SDK 把机器人运行时信息分三层暴露：**整机快照**（`robot.status()` / `faults()`，`status()` 同时带运行态和部分槽位状态袋）、**能力状态袋**（`robot.<slot>.status()`）、**生命周期与健康度**（每个槽位的 `lifecycle()` / `health()`）。三者都是 **GET-only** 的主动查询，没有订阅接口；变化通过事件推送，见 [事件与数据通道](./events-channels.md)。

## 整机聚合状态

| 成员 | 返回 | 说明 |
|------|------|------|
| `status()` | `RobotStatus` | 运行态（继承 `RobotState`）加上 `slots` 与 `entries` |
| `faults()` | `RobotFaults` | 按槽位聚合的当前故障袋 |
| `info(*, timeout_ms=0)` | `RobotInfo` | 机器人系统版本在 `system_version`；其余字段见 [Robot 入口](../../reference/robot.md) |
| `sdk_version` | `str` | SDK 自身版本（属性，非方法） |

### 运行态（在 `status()` 上）

| 字段 | 类型 | 说明 |
|------|------|------|
| `mode` | `RobotMode` | 运行模式：`Unknown` / `Idle` / `Running` / `Estopped` |
| `health` | `HealthState` | 健康度：`Unknown` / `Normal` / `Degraded` / `Fault` / `Fatal` |
| `root_causes` | `list[DiagnosticReason]` | 健康度不为 `Normal` 时的结构化根因（`code` / `source`）；正常时为空 |
| `domains` | `list[DomainHealth]` | 按域聚合的健康度与根因（`domain` / `health` / `reasons`），按域键排序 |
| `revision` | `int` | 状态修订号 |
| `timestamp_us` | `int` | 最近一次状态或根因变化的时刻（微秒） |
| `source_instance_id` | `str` | 来源实例 id |

便捷属性分两组，分别看两条轴：

| 看运行模式 | 看健康度 |
|------------|----------|
| `is_running` / `is_idle` / `is_estopped` | `is_normal` / `is_degraded` / `is_fault` / `is_fatal` |

运行模式与健康度是独立的：急停只让 `mode` 进入 `Estopped`，`health` 仍由故障与上电自检决定。所以「急停中但健康」`mode == Estopped and health == Normal` 是合法组合。

整机状态变化通过 `robot.events.robot_state_changed` 推送。

```python
st = robot.status()
print(st.mode.name, st.health.name)
for cause in st.root_causes:
    print(hex(cause.code), cause.source)
for domain in st.domains:
    print(domain.domain, domain.health.name)
print(robot.info().system_version, robot.sdk_version)
```

### 槽位状态袋（`status().slots`）

类型化袋子在 `st.slots` 上，不在 `RobotStatus` 的顶层。`slots.generation` / `slots.revision` 是状态袋文档自己的代际与修订号，和运行态的 `st.revision` 不是同一个数。

| 字段 | 类型 | 说明 |
|------|------|------|
| `generation` | `int` | 状态代际 |
| `revision` | `int` | 状态袋文档修订号 |
| `power_1` / `power_2` | `Status \| None` | 电源状态袋，见 [电源 Power](../../reference/power.md) |
| `head_camera` / `chest_camera` / `waist_camera` / `left_wrist_camera` / `right_wrist_camera` | `Status \| None` | 相机状态袋，见 [相机 Camera](../../reference/camera.md) |
| `screen` | `Status \| None` | 面屏状态袋，见 [面屏 Screen](../../reference/screen.md) |
| `voice` | `Status \| None` | 语音状态袋，见 [语音 Voice](../../reference/voice.md) |
| `lift` | `Status \| None` | 升降柱状态袋，见 [升降柱 Lift](../../reference/lift.md) |

只有提供 `status()` 的能力会被拆进这些字段，没有数据时为 `None`。`status().entries` 仍保留快照里的原始行（`slot_id` / `capability_id` / `status`），不限于上表这些槽位。

## 能力状态袋（Status）

提供 `status() -> Status` 的能力（power / 5 路相机 / screen / voice / lift）：

| 能力 | 状态袋字段 | 参考 |
|------|-----------|------|
| `robot.power_1` / `robot.power_2` | `energy`（%）/ `current`（A）/ `voltage`（V）/ `temperature`（℃）/ `is_charging` | [电源 Power](../../reference/power.md) |
| `robot.head_camera` 等 5 个相机 | `state`（`disconnected` / `idle` / `streaming` / `fault`）/ `sync_mode` / `registration_mode` / `color_active` / `depth_active` / `infrared_active` / `imu_active` / `calibration_generation` / `temperature_c` | [相机 Camera](../../reference/camera.md) |
| `robot.screen` | `activity`：`Activity.Idle` / `Image` / `Video`（StrEnum） | [面屏 Screen](../../reference/screen.md) |
| `robot.voice` | `activity`：`Activity.Idle` / `Listening` / `Speaking`（StrEnum） | [语音 Voice](../../reference/voice.md) |
| `robot.lift` | `height` / `velocity` / `enabled` / `homed` / `moving` | [升降柱 Lift](../../reference/lift.md) |

其余模块没有 `status()`，类型化袋子里没有它们的字段；`status().entries` 仍可能带上这些槽位的原始行。它们的状态通过各自的查询方法获取（如灯带用 `light.get_status()`）。

状态袋是 GET-only：没有 `subscribe_status`，跟踪变化请订阅该能力的事件流（相机有 `camera_session_changed`）。

```python
st = robot.power_1.status()
print(st.energy, st.voltage, st.is_charging)

cam = robot.head_camera.status()
print(cam.state, cam.color_active, cam.temperature_c)

act = robot.screen.status().activity
if act == "idle":   # Activity 是 StrEnum，可直接与字符串比较
    ...
```

## 故障（Fault）

- 整机聚合查询 `robot.faults() -> RobotFaults`：`revision` 加上每个槽位一个类型化故障袋字段（如 `faults.chassis`、`faults.left_arm`）；单槽位用 `robot.<slot>.faults()`。
- 故障袋结构统一为 `Faults(revision, records: list[FaultState])`；单条 `FaultState` 为 `code` / `source` / `state` / `severity` / `timestamp_us`。`code` 是诊断码，`0` 表示无故障。
- 故障**变化**通过事件推送：`robot.events.faults_changed`（整机，payload 为按槽位组织的 `RobotFaults`）/ `robot.<slot>.events.fault_changed`（单槽位，payload 为该槽位的 `Faults`）。
- 故障的 `code` 可用 `Catalogs` 本地化展示，见 [文本目录 Catalogs](../diagnostics/catalogs.md)。

```python
faults = robot.faults()
for record in faults.chassis.records:
    print(hex(record.code), record.severity, record.timestamp_us)

def on_faults(event):
    print(event.header.timestamp_us, event.faults.revision)

token = robot.events.faults_changed.subscribe(on_faults)
```

:::note 事件 payload 与查询结果形态不同
整机 `faults_changed` 事件的 payload 是类型化的 `RobotFaults`（按槽位分袋）；总线上同一事件的原始 payload 是扁平的 `RobotFaultSnapshot`（`revision` + 故障记录列表）。类型化入口已经替你完成组织，取原始事件自行解码时才需要处理扁平形态。
:::

### 故障事件脱敏样本

订阅 `robot.events.faults_changed` 收到的类型化事件（脱敏后的示意值，`severity` 与 `HealthState` 对齐，数值越大越严重）：

```python
FaultsChangedEvent(
    header=EventHeader(
        name="fabot.faults.changed",
        slot_id="",
        capability_id="",
        sequence=41,
        timestamp_us=1766467200123456,   # 事件产生的微秒时间戳
        trace_id="6f9c2e01-...",
        node_id="fabot-manager",
    ),
    faults=RobotFaults(
        revision=7,
        chassis=Faults(
            revision=7,
            records=[
                FaultState(
                    code=0x02010001,     # 领域 0x02（chassis）、模块 0x01（控制器）诊断码
                    source="chassis.driver",
                    state=1,            # 故障状态位
                    severity=2,        # 对应 HealthState.Degraded
                    timestamp_us=1766467199000000,
                )
            ],
        ),
        # 其余 22 个槽位的 records 为空列表，此处省略
    ),
)
```

同一事件在总线上的原始 payload 是扁平 JSON（`RobotFaultSnapshot`）：

```json
{
    "revision": 7,
    "faults": [
        {
            "capability_id": "chassis",
            "instance_id": "chassis-1",
            "code": 33619969,
            "source": "chassis.driver",
            "state": 1,
            "severity": 2,
            "timestamp_us": 1766467199000000
        }
    ]
}
```

两条形态描述的是同一件事：类型化入口把扁平记录按 `capability_id` 归入对应槽位的故障袋。处理原始事件时以上面的扁平形态为准；`instance_id` 是机器人侧实例编号，展示前按需脱敏。

## 生命周期与健康度

每个槽位有两个只读查询：

- `robot.<slot>.lifecycle() -> CapabilityLifecycleSnapshot`：`lifecycle` / `health` / `pbit_completed` / `source_instance_id`。
- `robot.<slot>.health() -> SlotHealth`：产品层「当前是否可用」视图，字段为 `is_usable` / `lifecycle` / `health` / `standing_faults` / `pbit_completed` / `source_instance_id`。

健康度是**存活、上电自检（PBIT）完成与常驻故障**三者折叠的结果：PBIT 未完成前 `health` 保持 `Unknown`。

`LifecycleState`（IntEnum）：

| 值 | 含义 |
|----|------|
| `Unknown` | 状态未知（未投影到描述符） |
| `Unconfigured` | 已加载但未配置 |
| `Inactive` | 已配置，未激活 |
| `Active` | 正常运行 |
| `Draining` | 正在排空（停止接收新任务） |
| `Failed` | 失败 |

`HealthState`（IntEnum）：`Unknown` / `Normal` / `Degraded` / `Fault` / `Fatal`。

```mermaid
stateDiagram-v2
    [*] --> Unconfigured
    Unconfigured --> Inactive
    Inactive --> Active
    Active --> Draining
    Draining --> Inactive
    Inactive --> Failed
    Active --> Failed
```

状态迁移由平台按适配器实际运行情况驱动，上图为典型路径；以 `lifecycle()` 返回值与 `lifecycle_changed` 事件的实际值为准。生命周期或健康度变化时推送 `robot.<slot>.events.lifecycle_changed`（payload 为 `CapabilityLifecycleSnapshot`）：

```python
def on_lifecycle(event):
    snap = event.lifecycle
    print(event.header.slot_id, snap.lifecycle.name, snap.health.name, snap.pbit_completed)

token = robot.left_arm.events.lifecycle_changed.subscribe(on_lifecycle)
```

槽位未绑定 adapter 时，`health()` / `lifecycle()` / `faults()` 仍可调用（返回未配置的快照，`health` 为 `Unknown`、`lifecycle` 为 `Unconfigured`），而 `get_config()` 与 `as_adapter()` 会抛 `AdapterUnbound`，能力方法则会下发到平台后失败或超时。先用 `has_adapter` 判断（见 [Robot 入口](../../reference/robot.md)）。

## 自检

上面的 `health()` / `lifecycle()` / `faults()` 都是**只读查询**，读的是平台已经算好的结果，不会驱动任何检查。要主动验一遍当前状态，用 `self_check()`：

```python
report = robot.io.self_check()          # 单槽位，返回 SelfCheckReport
summary = robot.self_check()            # 整机，返回 RobotSelfCheck
```

`self_check()` 会真的执行能力侧的检查钩子，并把结果写进故障锁存——所以它不只是观测，还会影响后续 `health()` / `faults()` 的结果。`health` 里的 `pbit_completed` 反映的是上电自检的完成情况，与主动触发的 IBIT 是两件不同的事。详见 [自检](../diagnostics/self-check.md)。

## 与其他页面的关系

- 按需触发的槽位与整机自检：[自检](../diagnostics/self-check.md)
- 整机事件与日志的订阅方式：[事件与数据通道](./events-channels.md)
- 日志、指标与冻结快照：[日志、指标与可观测性](../diagnostics/observability.md)
- 故障码的本地化文本：[文本目录 Catalogs](../diagnostics/catalogs.md)
- 急停后的恢复步骤：[故障排除](../../troubleshooting.md)
