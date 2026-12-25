---
title: Robot System Operations & Local Console
status: draft
owner: fabot-core
updated: 2026-12-24
---

# Robot System Operations & Local Console

This page is the on-site operations entry point: the software running on the robot host (the **robot system** below) provides the control plane, and the SDK is only a client of it. Day-to-day start/stop, version checks, log reading and the browser console are here; installation, upgrades and uninstall are in [Installing & Upgrading the Robot System](../python/getting-started/install.md), and parameters plus first-boot setup are in [Configuring the Robot System](./config.md).

## How it relates to the SDK

- The SDK (`fabot-sdk`, import name `fabot`) runs **inside your application process**; the robot system runs **on the robot host** and provides the control plane (port 7557 by default).
- `Robot.connect(...)` connects to the robot system. Capabilities, skills and platform services are all provided robot-side; the SDK gives you typed proxies on the application side.
- Both ship under **one product version number** and are meant to be paired — see [Version Compatibility](./compatibility.md).

```mermaid
flowchart LR
    App["Your application<br/>(fabot-sdk)"] -->|"Zenoh control plane, 7557"| System["Robot system<br/>(robot host)"]
    Console["fabot console<br/>(browser page)"] -->|"Same SDK path"| System
```

## Usually preinstalled with the robot

The robot system usually arrives with the robot: installed at the factory or during delivery, already configured for the machine model. So:

- You generally **do not install** the robot system yourself — connect to the robot as delivered.
- To reinstall, upgrade or replace a machine, follow [Installing & Upgrading the Robot System](../python/getting-started/install.md); configure parameters after a fresh install or swap with [Configuring the Robot System](./config.md).
- It is managed by the systemd unit `fabot.service`. A new installation enables that service with workloads idle. Whether workloads are already running at delivery depends on the deployment; `fabot status` shows the Manager service and the workload phase.

## The `fabot` command

An installed robot provides one entry point, `fabot`, run on the robot host. It is for operations only and does not replace the SDK; every command has a help page (`fabot help <command>` or `fabot <command> -h`).

| Command | Purpose |
|---------|---------|
| `fabot start` / `stop` / `restart` | Start / stop / restart the current robot workloads through Manager. Manager and the separate console stay online. `stop` waits for teleoperation and recording to release, then drains and stops every managed workload |
| `fabot status` | One summary: version, active slot, Manager service `fabot.service` active / enabled, workload phase and ready count, the applied scene, blockers, config overlays, and whether each port is listening. Read-only; exits 0 even when things are down |
| `fabot enable` / `disable` | Turn boot-time start of `fabot.service` on / off. Enabled after a new install |
| `fabot doctor` | Check install and runtime item by item; exits 1 when any check fails and prints the command that repairs it. While workloads are idle it skips business-port and frame shared-memory checks |
| `fabot logs [-f]` | Read the `fabot.service` journal |
| `fabot version` | Print the product root, architecture, active slot, version, and the program each command resolves to |
| `fabot console ...` | The local console, see below |

`start` / `stop` / `restart` submit through the local Manager and wait up to 60 seconds. A timeout returns 1 and leaves the operation in progress; use `fabot status` to see blockers. Only `start` tries to bring an offline Manager online through systemd. `enable` / `disable` only change boot-time start; they do not start or stop the unit. When privilege is required and the current user is not root, the command says what it is about to change and then lets `sudo` ask for the password.

To start, stop or restart the Manager process itself (`fabot.service`), use `fabot-admin start` / `stop` / `restart`. That is separate from workload start and stop above.

A typical first check on a new robot:

```console
$ fabot status          # Manager service, workload phase, listening ports
$ fabot doctor          # item-by-item health, fails carry the fix
$ fabot start           # after a new install, start workloads from the current configuration
$ fabot logs -f         # follow the journal through startup
```

Values follow the live system, so no fixed sample output is shown here.

## `fabot console`

`fabot console` is the **local web console** that ships with the robot system. Open the robot's address in a browser; no extra client is needed.

- It listens on `0.0.0.0:8787` by default, so the page is at `http://<robot address>:8787/`. When that port is taken it falls forward to the next free one and says so in the startup output.
- The top bar has six pages: Robot, Frames, Modules, Checks, Troubleshooting and Playground. The Robot page shows version, run mode, connection state, camera bindings and the fault summary; Modules puts capabilities, skills, services and environments on one page; Playground wires SDK calls into a flow that runs against mock or the live robot.
- The console is itself an SDK application: it connects to the local control plane through `Robot.from_config()`. That is why the page still loads when the robot system is down — it just reports that it is not connected.

![fabot console, Robot page: the top bar is the page list, the toolbar is motion, settings and e-stop, and the cards below are robot state, motion config and camera state](/images/robot-console-en.png)

*Captured from a development environment; model, version, camera bindings and similar fields follow the deployment.*

### Controlling the console

| Command | Purpose |
|---------|---------|
| `fabot console start` / `stop` / `restart` | Start / stop / restart `fabot-console.service`; `start` and `restart` print the access URLs once the port is listening |
| `fabot console status` | Print active / enabled, the port number and the port state; lists URLs when listening |
| `fabot console enable` / `disable` | Turn boot-time start on / off (off after install) |
| `fabot console` | Serve the page in the foreground, without the unit |
| `fabot console --bind HOST:PORT` | Set the foreground listen address; `0.0.0.0:8787` by default |

A few easy confusions:

- `fabot console stop` stops `fabot-console.service` only. A console started in the foreground with `fabot console` is a different process — end it with Ctrl-C.
- The console unit does not follow workload start and stop: `fabot stop` leaves the console and Manager running, and a console started first simply shows "not connected".
- The console is a human-facing operations page. To read the same state from an application, use the SDK: `robot.status()`, `robot.faults()`, `robot.logs` and friends, see [Status, Faults & Lifecycle](../python/usage/data/status-faults.md) and [Logs, Metrics & Observability](../python/usage/diagnostics/observability.md).

## On-site recording and teleoperation

Run these on the robot host. Flags are listed by `fabot <command> -h`:

| Command | Purpose |
|---------|---------|
| `fabot record DATASET --task TASK` | Open a recording session. Optional `--profile`, `--mode`, `--daily`, `--vr-trigger` |
| `fabot dataset …` | Local offline dataset maintenance: `inspect`, `validate`, `sync`, `export` and the rest, see `fabot dataset -h` |
| `fabot vr start [--robot HOST]` | Preview headset input. Preview is the default; real-robot follow is off by default |

## Related pages

- [Installing & Upgrading the Robot System](../python/getting-started/install.md): install, upgrade, rollback and uninstall
- [Configuring the Robot System](./config.md): user configuration, ports and environment variables, first-boot setup
- [Version Compatibility](./compatibility.md): how to check both versions and the one-version-number release convention
- [Connection & Robot Entry](../python/usage/basics/connection.md): `Robot.connect` and endpoint selection
- [Troubleshooting](../python/troubleshooting.md): cannot connect, `wait_ready` timeouts
