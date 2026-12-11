# API 参考页撰写规范（维护指南）

本文件定义 fabot SDK（Python 与 C++）能力 / 技能 / 平台服务 API 参考页的统一信息架构、MDX 组件用法与审核清单。本文件放在仓库根目录，不进入发布站点。

标杆试点页面：

- 简单模块（≤ 10 个方法）：`docs/{python,cpp}/{zh,en}/reference/screen.mdx`
- 复杂模块（> 10 个方法）：`docs/{python,cpp}/{zh,en}/reference/arm.mdx`

---

## 1. 统一信息架构（10 段式骨架）

每份能力参考页固定按「先心智模型与上手 → 再速查索引 → 再详细规格 → 最后类型与运行约束」的顺序组织：

1. **Frontmatter + `# 标题` + `<ApiHeader>`**：展示能力 ID、槽位、能力域、版本、资源锁策略、导入路径 / C++ 头文件、一句话定位与能力计数徽章。
2. **`## 核心概念与工作模型`（`## Core Concepts & ... Model`）**：
   - 讲清分层机制、坐标系约定、物理单位、状态机（FSM）前置条件、边界行为与同步/异步误差模型。
   - 适合用 1 张精简 Mermaid 流程图呈现数据/控制流（遵循深浅色主题规范，不写死颜色）。
3. **`## 快速上手`（`## Quick Start`）**：给出一段带结果校验的最小可运行代码，避免读者先读几百行签名才能上手。
4. **`## API 速查索引`（`## API Quick Index`）**：
   - 简单模块用 1 张总表；复杂模块按功能域拆成 2–4 张小表。
   - 每行必须包含：带页内锚点链接的名称、`<ApiBadge>` 类型徽章、默认超时、资源锁（如适用）、一句话说明。
5. **`## 代理属性`（`## Proxy Properties`，可选）**：若 Proxy 暴露坐标系/侧别/标识等只读属性（如 `ArmProxy` 的 `side` / `base_frame` / `eef_frame` / `tcp_frame` / `ft_frame`），独立成节列出；无则省略。
6. **`## 方法` / `## 方法与操作`（`## Methods` / `## Methods & Operations`）**：
   - **简单模块（≤ 10 个方法）**：方法直接用 `### <method_name>`。
   - **复杂模块（> 10 个方法）**：按功能域用 `### <功能组名>` 分组，具体方法用 `#### <method_name>`，保证右侧目录（TOC）简洁可扫读。
   - 高度同构的标量读写组（如 `arm` 的 8 对 `get_*` / `set_*` 限值命令）可合并为「统一签名模式 + 对照表」，避免 200+ 行样板重复。
   - 同组共享参数（如运动 Operation 的 `mode` / `duration` / `velocity` / `acceleration` / `jerk` / `wait_timeout`）在组头用 `:::note` 集中定义一次，各方法只列自身特有参数。
   - **强制保留原生 Markdown 标题**（`###` / `####`），禁止把方法名塞进组件 prop 里，以确保右侧目录、锚点跳转以及 `check:api` / `check:api:cpp` 机械校验正常工作。
7. **`## 数据通道`（`## Channels`）**：无通道时一行声明并链接到通用文档；有通道时先给总览表，再用 `#### <channel_name>` + `<ApiMetaBar kind="channel" />` 给出签名与一段读取示例，帧结构链接到类型定义，禁止重复粘贴相同字段表。
8. **`## 事件`（`## Events`）**：先列模块专属事件，再列继承的 `fault_changed` / `lifecycle_changed` / 通配 `subscribe`，附 `:::warning` 回调线程约束提醒。
9. **`## 数据类型与枚举`（`## Types & Enums`）**：
   - 本模块特有的结构体、返回包装体与枚举**集中在此单源定义一次**（标题用精确类名，如 `### ScreenStatus`、`### ArrivalThresholds`）。
   - 方法的「返回」或「参数」直接通过页内锚点链接到此处；通用类型（`Pose3d`、`Wrench3d`、`JointState`、`Outcome`、`TimingMode` 等）链接到 `./types.md`。
10. **`## 状态、故障与资源并发`（`## Status, Faults & Concurrency`）+ `## 相关`（`## See Also`）**：
    - 明确说明模块是否有 `status()` 状态袋（无则显式说明替代查询入口）。
    - 用一张资源锁表列清资源名、策略（`queue` / `reject`）、占用成员与无锁成员。
    - 给出本模块典型业务错误与故障排查方式；公共 Proxy 骨架（`health()` / `lifecycle()` / `faults()` / `self_check()` / `ping()` / 配置读写）收进 `<ApiDetails>` 折叠面板，指向总览页。

---

## 2. 轻量 MDX 组件清单（来自 `@theme`）

所有组件位于 `theme/api-ref/`，已在 `theme/index.tsx` 导出，均支持浅色/深色主题、纯静态渲染（兼容离线包 `file://`），并在 `SSG_MD`（`llms.txt` / 单页 `.md` 导出）下自动降级为干净的 Markdown：

```mdx
import { ApiBadge, ApiDetails, ApiHeader, ApiMetaBar } from '@theme';
```

- **`<ApiHeader>`**：页首元数据卡片。必填 `id` / `slots` / `domain` / `version`，可选 `resource` / `importPath` / `summary` / `traits`。
- **`<ApiBadge>`**：语义徽章。`kind` 支持 `command` / `operation` / `channel` / `event` / `property` / `alias` / `required` / `optional` / `resource` / `timeout` / `overload` / `neutral`。
- **`<ApiMetaBar>`**：放在方法/通道标题正下方的单行特征栏。支持 `kind` / `timeout` / `resource` / `alias` / `overloads` / `cancellable`。
- **`<ApiDetails>`**：基于原生 `<details><summary>` 的折叠面板，用于收起次要请求体列表、公共类型索引或公共 Proxy 骨架，离线包无需 JS 即可展开。

---

## 3. Python 与 C++ 双轨对等要求

- **同槽位同扩展名**：两轨同名页必须同时为 `.mdx`（或同时为 `.md`），`npm run check:symmetry` 会机械校验。
- **同深度不同写法**：
  - Python 页以 `.pyi` / `types.py` / `status.py` 为事实来源，标注关键字参数分隔符 `*`、代理层解包类型（如 `Float64 -> float`）与只读属性。
  - C++ 页以 `*_proxy.hpp` / `*_generated.h` / `*_status.hpp` / `*_events.hpp` 为事实来源，显式给出 Command 的**便捷重载**与 **request 结构体重载**、Operation 的 request 结构体字段、`std::chrono::milliseconds` 超时、`std::unique_ptr` 判空提醒以及 `on_event` / `on_frame` 回调用法。
- **C++ 标题命名注意**：`scripts/check-doc-api-cpp.py` 会校验 `###` / `####` 下的所有单个英文标识符是否存在于生成头中。英文 C++ 页中，非 API 符号的小节标题应使用 `##` 或多词短语（如 `### State & Sensors`、`### Resource Locking`）。

---

## 4. 逐页改造核对清单

每完成一个模块（Python/C++ × 中/英共 4 页）后逐项核对：

- [ ] 所有方法名、参数名、默认值、返回类型与最新 `.pyi` / `.hpp` 完全一致，无遗漏或过期默认值。
- [ ] 中英文正文无混杂未翻译描述；无 `schemas/`、`fabot_system`、Contract YAML 等内部术语。
- [ ] 每个速查表锚点与页内类型锚点可正常跳转。
- [ ] `npm run check:symmetry` 通过。
- [ ] `npm run check:api` 与 `npm run check:api:cpp` 通过。
- [ ] `npm run build` 与 `RSPRESS_BASE=/fabot-sdk-docs/ npm run build` 零错误，离线包校验通过。
