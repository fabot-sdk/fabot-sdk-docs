---
title: Robot System Operations & Local Console
status: draft
owner: fabot-core
updated: 2026-12-31
---

# Robot System Operations & Local Console

This page is the on-site operations entry point: the software running on the robot host (the **robot system** below) provides the control plane, and the SDK is only a client of it. Day-to-day start/stop, version checks, log reading and the browser console are here; installation, upgrades and uninstall are in [Installing & Upgrading the Robot System](./install.md), and parameters plus first-boot setup are in [Configuring the Robot System](./config.md).

## Check status first

Run `fabot status` on the robot host for version, active slot, workload phase and console URL. Use `fabot doctor` for installation and runtime checks. Remote control commands accept a target, for example `fabot -t HOST workload status`. Daemon, system, motion workspace and offline dataset maintenance commands run locally.

## Workloads, modules and processes

| Scope | Commands | Effect |
|---|---|---|
| Workload | `fabot workload status`, `fabot start`, `fabot stop`, `fabot restart` | Management and console remain online |
| Local motion | `fabot motion status`, `fabot motion start [--with-deps]`, `fabot motion stop [--cascade]` | Start/stop `fabot_ocs2` locally (temporary runtime target only; does not alter deployment or scenarios; supports `--dry-run`) |
| Temporary overrides | `fabot module list`, `fabot module start ID`, `fabot module stop ID` | Instance only. Use `fabot module clear-override ID` to restore the baseline |
| Supervised unit | `fabot unit status UNIT`, `fabot unit restart UNIT` | May affect several modules in the same process |
| System service | `fabot daemon status`, `fabot daemon restart` | Controls `fabot.service` and may restore previous workload intent |
| Boot startup | `fabot daemon enable`, `fabot daemon disable` | Retains workload intent |

Starting can power equipment. Inspect `fabot module deps ID` before adding `--with-deps`. Review affected dependents before stopping with `--cascade` (restarting motion does not automatically restore stopped dependents; in external launch mode `fabot motion start/stop` affects only the Fabot-managed link process). A wait timeout (exit code 5) leaves the operation running. Check `fabot workload operation get ID`.

## Scenarios and configuration

> Since 1.2.0-beta.1 · Fresh installations associate the default scenario v1 without starting the workload. Upgrades keep existing associations. New scenarios use the saved current configuration by default, with a blank option. Temporary scenarios support independent auto-reclaim bindings for onboard VR (`fabot teleop vr preview`), joystick teleop (`fabot teleop joystick start` / `stop`), and continuous recording (`fabot dataset record`), while preserving base deployments, manually started modules, and other active sessions.

Inspect `fabot scenario current` and `fabot scenario stack`. Use `fabot config pending` to compare committed and applied settings. Use `fabot config apply-pending` or `fabot config discard-pending` for the entire pending set. Other immediate updates may also apply pending changes.

## Embedded console

> Since 1.2.0-beta.1 · Open Hardware configuration from the whole-robot overview or motion control. Select a device to check motion hardware, camera serial numbers and communication settings. Follow its save prompts. Inspect faults and warnings from device badges or the header. Underlined fault sources open the relevant configuration. Import and export whole-robot settings in Global settings.

The console starts with the management service. Use `fabot open` to launch a browser or `fabot open --no-open` to print the URL. The default listener is `0.0.0.0:8787`. If busy, the service tries higher ports. Use the reported URL. Set `FABOT_CONSOLE_BIND` in the service environment or disable the console with `FABOT_CONSOLE_ENABLED=0`.

- **Motion settings & tuning**: Dual-arm parameters and calibration stay expanded with JSON copy/paste validation (1.2.0-beta.2). Module configuration displays local motion parameter sources and diffs, and saves, switches, and restores scenario-scoped `fabot_ocs2.tuning` overrides (checked against the model and isolated from machine connections and calibration). Stopping motion while dependent modules are active prompts with the dependency list before cascading.
- **Weak-network & brief-glitch resilience**: During brief feedback gaps, teleop shortcut hints, fault/status readings, and active camera previews briefly retain their last display marked as unverified/previous without extending the hold window, and clear immediately on disconnect, tracking loss, or E-stop. Motion control preserves edited targets across brief feedback anomalies and re-checks devices and start poses within a timeout before dispatching.
- **3D view**: The console shows the head in live recording and replay even with arm feedback alone. It displays missing head joints at zero for that frame and shows a notice at the lower right. These display values are never recorded.

### INEX local settings and runtime diagnostics

Find `fabot_inex` in the current scenario’s Services. The scenario stores the startup policy. Resolve scenario drafts before opening Configuration. Choose external or managed mode and set timeouts. Use Save to this machine while the workload is idle, motion and monitoring are stopped, and no configuration is pending. Settings persist across scenarios and take effect on the next monitor start. Saving neither migrates nor starts the container.

During operation or after startup failure, use the waveform button to open Runtime diagnostics. Check container and headless environment status, bus, telemetry, controller communication and arm power. Without a valid report, readings are unknown. Readiness and admission checks cannot confirm servo command delivery.

## Logs and faults

Follow service logs with `fabot obs logs --daemon -f`. Inspect motion logs with `fabot obs logs --unit fabot_ocs2`. Check `fabot obs faults` and `fabot safety status`. Use `fabot motion doctor` for iNexus checks and `fabot motion inex prepare -h` for existing container migration.

## Teleoperation and recording

The recording workspace expands Recording Settings by default above the Explorer on the left. It uses fixed manual episode splitting and automatically listens for stock VR recording combos in the foreground (Right Grip + A to start, Right Grip + B to stop while in UPDATE). Use tabs to switch between live recording and replay. Start with four monitors, focus on one panel, resize it or inspect synchronized joint curves. If recording and frame alignment are deployed but stopped, start them temporarily from the page—they reclaim automatically after writes drain. Under automatic alignment, chest (`chest_camera/color`) and waist (`waist_camera/color`) color cameras can be optionally selected (off by default); when selected action targets are missing, live monitoring lists them and offers one-click deselection. CLI example: `fabot dataset record cups --source head_camera/color --source left_arm/joints`.

Use `fabot teleop status` to inspect inputs and `fabot teleop vr preview` for preview only. `fabot teleop vr follow` sends motion commands; adjust translation/rotation scales and sample timeout under VR Teleop Preset in the Scenarios library. Manage gamepads with `fabot teleop joystick status|start|stop`. Leave UPDATE, return to STORAGE and verify physical standstill per site procedure before handoff. Stopping publication or closing a browser cannot guarantee standstill. Never send concurrent motion commands.

Recording follows `alignment.fps`. Repeat `--source` to select streams. Use the first command for physical feedback, the second for VR bridge input and the third only in isolated simulation.

```bash
fabot dataset record feedback --source chassis/odom
fabot dataset record follow --source chassis/vr_twist_target --source chassis/odom --vr-trigger stock
fabot dataset record demo --source chassis/sim_twist_target --source chassis/sim_odom
```

Set `pico.chassis_source` before VR capture. It defaults to `disabled`. Use `bridge` for physical hardware. Forwarding velocity on the in-house chassis also requires `network.cmd_vel_enabled`. Use `simulation` only in isolation. Shortcuts 50, 51 and 53 start, stop and soft-delete the latest eligible episode. Shortcut 52 no longer annotates. See `fabot dataset -h` for offline validation and export.

## Related pages

- [Installing & Upgrading the Robot System](../python/getting-started/install.md): install, upgrade, rollback and uninstall
- [Configuring the Robot System](./config.md): user configuration, ports and environment variables, first-boot setup
- [Version Compatibility](./compatibility.md): how to check both versions and the one-version-number release convention
- [Connection & Robot Entry](../python/usage/basics/connection.md): `Robot.connect` and endpoint selection
- [Troubleshooting](../python/troubleshooting.md): cannot connect, `wait_ready` timeouts
