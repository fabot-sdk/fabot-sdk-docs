---
title: 连接与 Robot 入口
status: draft
owner: fabot-core
updated: 2026-12-09
---

# 连接与 Robot 入口

`fabot::Robot` 是 C++ SDK 的入口。本页讲连接、等待就绪、连接状态与槽位访问。

> 本页与 [Python 文档同名页](../../../python/usage/basics/connection.md) 逐路径对应，内容是 C++ SDK 的写法。

## 建立连接

两个重载，都返回 `fabot::client::Future<Robot>`，即 `std::future<Result<Robot>>`：

```cpp
// 用地址与端口
auto future = fabot::Robot::connect("127.0.0.1", 7557);

// 或用 ClientConfig
fabot::client::ClientConfig config;
config.client_id = "my_app";
auto future2 = fabot::Robot::connect(config);
```

取结果：

```cpp
auto result = future.get();
if (!result) {
    std::cerr << "connect failed: " << result.error().message << '\n';
    return 1;
}
auto robot = std::move(result.value());
```

:::warning Robot 只能移动，不能拷贝
`Robot` 的拷贝构造与赋值都删除了。要用 `std::move(result.value())` 持有；跨函数传递时用 `Robot&&` 或返回值。
:::

## 连接选项

`ClientOptions` 的关键字段：

| 字段 | 默认 | 说明 |
|------|------|------|
| `resolve_timeout` | 1000 ms | 槽位解析、目录读取 |
| `command_timeout` | 3000 ms | 普通命令缺省超时 |
| `config_apply_timeout` | 10000 ms | ApplyConfig 等待槽位迁移 |
| `resolve_cache_ttl` | 30000 ms | 解析缓存有效期 |
| `channel_renew_threads` | 2 | 通道续租线程数 |

所有数值字段必须为正，否则构造抛 `std::invalid_argument`。

## 等待就绪

```cpp
robot.wait_ready();                       // 等已启用、必需且已绑定的槽位
robot.wait_ready({"left_arm"});           // 只等指定槽位
```

`wait_ready` 只看 `enabled && essential && adapter_id` 的槽位，未装的能力静默跳过。

## 连接状态

```cpp
std::cout << robot.connection().connected() << '\n';

auto token = robot.connection().subscribe([](fabot::client::ConnectionState state) {
    // state.connected
});
```

## 槽位访问

槽位是**方法**不是属性，且一碰就解析：

```cpp
if (robot.has_adapter("screen")) {
    robot.screen().show_text("hello");
}
```

判断可用性别用 `has_adapter`——它不看生命周期，用 `health().is_usable`。

## 关闭

C++ 没有 `with` 的等价物，离开前显式 `close()`：

```cpp
robot.close();
```

## 相关

- [Robot 门面](../../reference/robot.md)：全部整机入口
- [命令与长时操作](./commands-operations.md)：`Result` 与错误
- [从 Python 迁移](../testing/migration.md)：连接形态的差异
