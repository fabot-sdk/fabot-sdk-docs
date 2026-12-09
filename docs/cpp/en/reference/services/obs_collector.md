---
title: Observability Collector (ObsCollector)
status: draft
description: The C++ ObsCollectorServiceHandle — the resident service persisting logs, metrics and events; start/stop, state and typed config.
owner: fabot-core
updated: 2026-12-09
---

# Observability Collector (ObsCollector)

`robot.services().obs_collector()` returns an `ObsCollectorServiceHandle`, the resident robot-side process that persists logs, metrics and events.

Header: `<fabot/services.hpp>`.

## Method index

| Method | Meaning |
|--------|---------|
| `start()` | Launch the process; does not wait for readiness |
| `stop()` | Stop the process |
| `restart()` | Restart the process |
| `state()` | `fabot::client::ServiceState` |
| `is_running()` | Whether it runs |
| `get_config()` / `set_config(cfg)` | `fabot::services::obs_collector::ObsCollectorConfig` |

## Usage

```cpp
auto& obs = robot.services().obs_collector();
if (!obs.is_running()) {
    obs.start();
}

auto cfg = obs.get_config();
// adjust quota or retention, then write back
obs.set_config(cfg);
```

## Reading on-disk state

Quota usage, per-directory usage and the freeze file list are not part of the config; read them through `robot.obs().store()`:

```cpp
const auto store = robot.obs().store();
std::cout << store.root << " used " << store.used_bytes << " / "
          << store.quota_bytes << '\n';
```

That query times out when the collector is not running — check `is_running()` first.

## See also

- [Skills, Services and Typed Configuration](./index.md)
- [Logs, Metrics & Observability](../../usage/diagnostics/observability.md): using logs, metrics and freezes
- [ObsCollector (Python)](../../../python/reference/services/obs_collector.md): the same capability in the Python reference
