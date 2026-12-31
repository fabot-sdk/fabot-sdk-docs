---
title: 机器人系统运维与本地控制台
status: draft
owner: fabot-core
updated: 2026-12-31
---

# 机器人系统运维与本地控制台

本页是现场运维入口：机器人主机上运行的那套软件（下称**机器人系统**）提供控制面，SDK 只是连到它的客户端。日常启停、查版本、看日志、打开浏览器控制台都在这里；安装、升级与卸载见 [机器人系统安装与升级](./install.md)，参数配置与首次开机配置见 [机器人系统配置](./config.md)。

## 先检查状态

在机器人主机执行 `fabot status` 查看版本、活动槽、业务阶段和控制台地址。用 `fabot doctor` 诊断安装和运行环境。远端控制命令可用 `fabot -t HOST workload status`。守护进程、系统安装、运控工作区和离线数据集维护只支持本机。

## 业务、模块与进程

| 目标 | 命令 | 影响 |
|---|---|---|
| 整机业务 | `fabot workload status`、`fabot start`、`fabot stop`、`fabot restart` | 启停业务，保留管理服务和控制台 |
| 本机运控 | `fabot motion status`、`fabot motion start [--with-deps]`、`fabot motion stop [--cascade]` | 启停 `fabot_ocs2`（仅临时运行目标，不改部署或场景，可用 `--dry-run` 预览） |
| 临时调整模块 | `fabot module list`、`fabot module start ID`、`fabot module stop ID` | 仅当前实例有效，`fabot module clear-override ID` 恢复基线 |
| 监督单元 | `fabot unit status UNIT`、`fabot unit restart UNIT` | 可能影响同一进程的多个模块 |
| 系统服务 | `fabot daemon status`、`fabot daemon restart` | 作用于 `fabot.service`，可能恢复上次业务运行意图 |
| 开机自启 | `fabot daemon enable`、`fabot daemon disable` | 不清除业务运行意图 |

启动可能使设备上电。缺少上游依赖时先用 `fabot module deps ID` 检查，再决定是否追加 `--with-deps`。停止时如有依赖方，核对影响后才使用 `--cascade`（再次启动运控不会自动恢复已停的下游模块；外部启动模式下 `fabot motion start/stop` 仅影响 Fabot 管理的连接进程）。等待超时（退出码 5）不代表操作已取消，用 `fabot workload operation get ID` 查看结果。

## 场景和配置

> 1.2.0-beta.1 起 · 首次安装会保存并关联「默认场景」v1，不会自动启动业务。升级沿用原有关联。新建场景默认提取已保存的当前配置，也可选择空白场景。临时场景按实例增加需求：机载 VR（`fabot teleop vr preview`）、普通手柄（`fabot teleop joystick start` / `stop`）与连续录制（`fabot dataset record`）均支持按业务绑定独立自动回收，保留原有部署、手动启动以及其他实例仍在使用的模块。

用 `fabot scenario current` 和 `fabot scenario stack` 核对当前场景与切换历史。`fabot config pending` 列出已提交但尚未应用的修改。`fabot config apply-pending` 和 `fabot config discard-pending` 分别整体应用和放弃暂存。立即应用其他修改也可能使暂存生效。

## 内嵌控制台

> 1.2.0-beta.1 起 · 从「整机总览」或「运动控制」顶部打开「硬件配置」，选择设备后核对运控硬件、相机序列号和通信参数。按各设备的提示保存。设备角标和标题栏可查看故障与警告，点击带下划线的故障来源可定位配置。整机配置导入导出在「全局设置」。

控制台随管理服务启动。执行 `fabot open` 打开浏览器，或用 `fabot open --no-open` 只打印地址。默认监听 `0.0.0.0:8787`，端口被占用时顺延，以实际地址为准。可在服务环境中设置 `FABOT_CONSOLE_BIND`，或用 `FABOT_CONSOLE_ENABLED=0` 关闭页面。

- **运控设置与调参**　「双臂参数与标定」固定展开，支持整组 JSON 复制与粘贴校验（1.2.0-beta.2）。可在模块配置中查看本机运控参数来源与差异，按场景版本保存、切换和还原 `fabot_ocs2.tuning` 调参（校验机型并隔离本机连接与标定）。停止存在下游依赖的运控模块时，页面会先列出依赖列表并确认后再级联停止。
- **弱网与短暂异常保护**　弱网下短暂缺少反馈时，遥操快捷键、故障与状态读数和已开始的相机预览短暂保留上次显示并标为「待核实」或「上次画面」，不延长保留时间；收到明确断开、跟踪丢失或急停时立即撤销。运动控制面板在短暂反馈异常后保留目标草稿并在发令前限时复核，避免误发或持续禁用。
- **3D 视图**　实时录制和回放的 3D 视图在仅有机械臂反馈时也显示头部。同帧缺失的头部关节以零位示意，右下角会提示。示意值不会写入录制数据。

### INEX 本机设置与运行诊断

在当前场景的「服务」中找到 `fabot_inex`。启停规则随场景保存。先处理场景草稿，再打开「配置」，选择外部管理或自动管理并设置各项超时。业务空闲、运控和监测都已停止且没有待生效配置时，点击「保存到本机」。设置独立于场景，下次启动监测时读取。保存不会迁移或启动容器。

运行中或启动失败时，点击波形按钮打开「运行诊断」，检查容器、无图形环境、总线、遥测、控制器通信和双臂上电反馈。没有有效报告时读数为未知。就绪或通过准入检查不代表伺服指令已送达。

## 日志与故障

用 `fabot obs logs --daemon -f` 跟踪服务日志，`fabot obs logs --unit fabot_ocs2` 查看运控日志。用 `fabot obs faults` 和 `fabot safety status` 检查故障与安全状态。iNexus 环境检查使用 `fabot motion doctor`，已有容器迁移见 `fabot motion inex prepare -h`。

## 遥操和录制

数据录制工作台左侧默认展开「录制设置」，下方是「资源管理器」入口。工作台固定手动分段，前台自动监听原版 VR 录制组合键（进入 UPDATE 后右握 + A 开录、右握 + B 停录）。用标签页在实时录制和回放间切换。默认四路监看，可进入专注模式、缩放面板或联动查看关节曲线。若录制与帧对齐已部署但停用，可在页面点击「临时启动录制模块」，写盘排空后自动回收。自动对齐时可额外选录胸部（`chest_camera/color`）和腰部（`waist_camera/color`）彩色相机（默认关闭）；若勾选的动作目标缺失，实时监看会列出缺失目标并支持「取消勾选缺失目标」。命令行可用 `fabot dataset record cups --source head_camera/color --source left_arm/joints`。

`fabot teleop status` 查询遥操状态，`fabot teleop vr preview` 只预览，`fabot teleop vr follow` 会发送运动指令；可在场景库的「VR 遥操预设」调整平移/旋转倍率与采样超时。普通手柄使用 `fabot teleop joystick status|start|stop`。切换来源前退出 UPDATE，回到 STORAGE，按现场规程确认实体停稳。停止发布或关闭浏览器不能保证设备停稳。禁止其他来源并行发令。

录制跟随帧对齐的 `alignment.fps`。用重复的 `--source` 选择数据流。实机和隔离模拟分别使用以下命令。

```bash
fabot dataset record feedback --source chassis/odom
fabot dataset record follow --source chassis/vr_twist_target --source chassis/odom --vr-trigger stock
fabot dataset record demo --source chassis/sim_twist_target --source chassis/sim_odom
```

VR 底盘来源由 `pico.chassis_source` 设置，默认 `disabled`。实机桥接用 `bridge`，自研底盘转发速度还需单独启用 `network.cmd_vel_enabled`。仅在隔离环境使用 `simulation`。快捷键 50 开录、51 停录、53 软删除最近符合条件的段，52 不再标注。离线检查和导出见 `fabot dataset -h`。

## 相关页面

- [机器人系统安装与升级](../python/getting-started/install.md)：安装、升级、回滚与卸载
- [机器人系统配置](./config.md)：用户配置、端口与环境变量、首次开机配置
- [版本配套](./compatibility.md)：两端版本的查看方式与同版本发布的约定
- [连接与 Robot 入口](../python/usage/basics/connection.md)：`Robot.connect` 与端点选择
- [故障排除](../python/troubleshooting.md)：连不上、`wait_ready` 超时
