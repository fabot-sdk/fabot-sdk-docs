---
title: 自检（Self-check）
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 自检（Self-check）

槽位级与整机级自检：跑 IBIT 并读报告。

> 本页与 [Python 文档同名页](../../../python/usage/diagnostics/self-check.md) 逐路径对应，内容是 C++ SDK 的写法。

## 与健康度的区别

`health()` 是只读快照；`self_check()` 会**实际执行**上电自检钩子并写入故障锁存。前者便宜、后者有副作用。

## 槽位自检

```cpp
const auto report = robot.left_arm().self_check();
if (report.overall != fabot::client::SelfCheckVerdict::Pass) {
    for (const auto& item : report.items) {
        std::cout << "0x" << std::hex << item.code
                  << " verdict=" << static_cast<int>(item.verdict) << '\n';
    }
}
```

省略超时用服务端默认钩子预算（约 5 秒），客户端等 10 秒。急停或生命周期不允许自检时，服务端返回 `overall = Fail` 的报告，SDK 原样返回。

## 整机自检

```cpp
const auto report = robot.self_check();
std::cout << "overall=" << static_cast<int>(report.overall)
          << " slots=" << report.slots.size() << '\n';
```

按规格顺序对每个已启用且有适配器的槽位各跑一次。某一槽失败不打断后续槽，整机 `overall` 为 `Fail`；一个槽都没跑则为 `Skip`。技能与服务不参与。

## 枚举

| 枚举 | 取值 |
|------|------|
| `SelfCheckVerdict` | `Unknown` / `Pass` / `Fail` / `Skip` |
| `SelfCheckType` | `Unknown` / `Pbit` / `Cbit` / `Ibit` |

## 相关

- [状态、故障与生命周期](../data/status-faults.md)
- [核心类型与枚举](../../reference/types.md)：自检结构体字段
- [错误处理](./errors.md)

## 相关


