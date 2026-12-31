---
title: 示例索引
status: draft
owner: fabot-core
updated: 2026-12-29
---

# 示例索引

按能力查阅完整示例。通用机制见 [常规操作](../index.md)，接口签名见 [参考总览](../index.md)。

示例统一用本机回环地址 `Robot.connect("127.0.0.1", 7557)` 连接；机器人控制面不在本机时换成它的实际地址。SDK 与机器人控制面跑在同一台主机上时，也可以省略地址，写成 `Robot.connect()`，由默认配置自动发现端点，见 [连接与 Robot 入口](../usage/basics/connection.md)。

## 已有示例

| 主题 | 页面 |
|------|------|
| 急停与故障事件 | [急停](./robot.md) |
| 底盘导航、位姿导航与速度伺服 | [导航](./chassis.md) |
| 全身运动体制、回零与质心 | [运动](./motion.md) |
| 单臂关节 / 位姿运动、六维力与柔顺 | [机械臂运动](./arm.md) |
| 双臂协同、耦合与导纳拖拽 | [双臂运动](./arms.md) |
| 躯干关节与腰部升降 / 前探 | [躯干](./body.md) |
| 夹爪开合、速度与力上限 | [夹爪](./gripper.md) |
| 灵巧手开合与触觉阵列 | [灵巧手](./hand.md) |
| 头部俯仰 / 偏航与模式 | [头部运动](./head.md) |
| 面屏文本、图片与视频 | [面屏](./screen.md) |
| 灯带模式、颜色与亮度 | [灯效](./light.md) |
| 电量与充电状态 | [电源](./power.md) |
| 升降柱高度、回零与伺服 | [升降柱](./lift.md) |
| 抓拍、标定与图像流 | [相机](./camera.md) |
| 音频采集、播放与唤醒 | [语音](./voice.md) |
| 手柄状态与 VR 预览 | [遥操作](./teleop.md)。旧能力槽位已删除，当前入口见 [joystick_teleop](../reference/skills/joystick_teleop.md) / [vr_teleop](../reference/skills/vr_teleop.md) |
| GPIO 线占用与电平读写 | [IO 线](./io.md) |
| 坐标查询、位姿换算与点云反投影 | [坐标系](./frames.md) |
| 离线开发 | [Mock](./mock.md) |
| 配置冲突重试 | [配置重试](./configuration.md) |
