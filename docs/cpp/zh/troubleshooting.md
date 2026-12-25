---
title: 故障排除
status: draft
owner: fabot-core
updated: 2026-12-17
---

# 故障排除

按症状组织的 C++ 排查条目。通用定位手段：同步调用失败抛 `fabot::client::SdkError`（`std::runtime_error` 子类），诊断码在 `code`，失败原因与排查建议在 `diagnostics.description` 与 `diagnostics.advice`（传输层读 `Result::error()` 的同名字段），见 [错误处理](./usage/diagnostics/errors.md)；整机状态用 `robot.status()`，故障用 `robot.faults()`。

## 连不上

`fabot::Robot::connect(...).get()` 返回的 `Result` 为假时先看 `error()`：

| `category` | 可能原因 | 排查 |
|------------|----------|------|
| `TransportError` / `Unavailable` / `Timeout` | 网络不通、控制面未运行、端口被拦 | 确认端点与端口（默认 7557）；机器人主机上 `fabot status`；放行防火墙 |
| `Unauthorized` | 鉴权失败 | 核对 `ClientConfig.auth_token` |
| `ProtocolIncompatible` | 两端版本不配套 | 换成同一版本，见 [版本配套](../robot-system/compatibility.md) |

## 链接或运行时报找不到库

- 装到了非默认前缀？CMake 要带 `-DCMAKE_PREFIX_PATH=DIR`；
- 运行时 `libfabot_sdk.so` 找不到？默认前缀装完会跑 `ldconfig`；自定义前缀靠 `RUNPATH($ORIGIN)`，库必须留在安装好的 `lib/` 里，不要单独拷走。

## `wait_ready` 一直不返回

- 槽位未启用、未标记必需，或没有绑定适配器——`wait_ready` 只等这三者都满足的槽位；
- 显式传槽位缩小范围：`robot.wait_ready({"left_arm"})`；
- 查看 `robot.status().health` 与 `robot.faults()` 定位是哪个域出了问题。

## 调用抛 std::logic_error

三种来源：

| 来源 | 含义 |
|------|------|
| 在 I/O 线程上调同步接口 | 把阻塞调用移到自己的线程 |
| `Result::value()` / `error()` 取错分支 | 先 `if (result)` 再取 |
| `Result` 里没有值还调 `value()` | 同上 |

## Operation 一直 Queued

资源被占用。运动类操作共享该模块的资源并排队——前一个 `move_*` 没结束，后一个就排队。查前一个的终态，或 `cancel()`。

## 通道收不到帧

| 现象 | 原因 |
|------|------|
| 开通道就报 `is not stubbed` | 在 Mock 下没有注入订阅 stub，见 [Mock](./usage/testing/mock.md) |
| 帧 schema 不匹配抛 `runtime_error` | 客户端与机器人端载荷版本不一致，对齐版本 |
| 收到帧但很稀 | QoS 是 `Latest`，慢消费者丢旧帧是预期；需要全量改 `Reliable` |

## 升降柱或相机没反应

先确认槽位可用：

```cpp
if (!robot.lift().health().is_usable) {
    // 生命周期不是 Active 或健康为 Fault / Fatal
    const auto lifecycle = robot.lift().get_lifecycle();
    const auto faults = robot.lift().get_faults();
}
```

## 相关

- [错误处理](./usage/diagnostics/errors.md)：错误模型
- [诊断码参考](./reference/error-codes.md)：码表
- [机器人系统运维](../robot-system/operations.md)：现场命令与控制台
