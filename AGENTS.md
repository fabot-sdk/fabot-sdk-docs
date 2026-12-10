# AGENTS.md

面向 AI / 自动化助手的仓库操作指南。人类可读总览见 [`README.md`](README.md)。

## 地图

本仓库是 fabot SDK（`fabot-sdk` Python wheel 与 `fabot-sdk-cpp` C++ 归档）与机器人系统的**用户文档**站点，Rspress 构建。**只写用户面**：SDK 本身，以及机器人主机上那套软件（公开称谓**机器人系统**）的安装、配置与现场运维；不写 fabot_system 平台内部设计。SDK 源码与契约在 `../fabot_system`（本仓库只读引用，不改）。

机器人系统部分的事实来源（同样只读引用）：`../fabot_system/docs/deployment.md`（安装、槽位、回滚、卸载）、`docs/tools/fabot.md` / `fabot-admin.md` / `console.md`（命令与控制台）、`docs/zenoh-topology.md`（端口）、`docs/observability-security.md`（日志与观测）、`docs/troubleshooting.md`，以及 `packaging/boot/fabot-install.sh` / `fabot-uninstall.sh` / `fabot-bootstrap-install.sh` 的 `--help` 文本。写这些页面时以脚本 `-h` 与单元文件为准，不要照抄构建、打包、CI、契约与内部实现。

**Python API 事实来源按优先级取第一个存在的路径**（不同检出 / 构建状态下可用路径不同）：

1. 最新生成的客户端包：`../fabot_system/build/amd64/colcon/fabot_sdk_py/generated/client_install/fabot/`
2. 已安装前缀：`../fabot_system/build/amd64/prefix/fabot_sdk_py/lib/python3.12/site-packages/fabot/`
3. 发行物 wheel：`../fabot_system/release/fabot_sdk-*.whl`（解包后使用）

`_version.py` 里的版本号不一定随每次构建更新，**判断 API 是否存在以 `.pyi` / `*.py` 的实际定义为准**，不要用版本字符串比对。

**C++ API 事实来源按优先级取第一个存在的路径**：

1. 最新生成的公开头：`../fabot_system/build/amd64/colcon/fabot_sdk_cpp/generated/public/include/fabot/`
2. 已安装前缀：`../fabot_system/build/amd64/cpp-sdk/prefix/include/fabot_sdk_cpp/fabot/`

共享客户端类型（`Result` / `RobotState` / `FrameSystem` / TF 类型）不在生成头里，到 `../fabot_system/src/client/fabot_client_cpp/include/fabot_client_cpp/` 与 `../fabot_system/src/schemas/tf/fabot/` 查。安装与 CMake 契约以 `packaging/cpp_sdk/fabot_sdk_install.sh`、`fabot_sdk_uninstall.sh` 的 `--help` 与 `fabot_sdkConfig.cmake.in` 为准。C++ 与 Python 的已知差异（坐标系缺口、运动接口只收 request 对象、同步层丢诊断码、Mock 通道不 stub、独立发行）见 `docs/cpp/<lang>/reference/differences.md`，改任一套 SDK 的接口时两页都要核对。

站点分**三条并行入口**，各自成树：**Python 文档轨**（`docs/python/<lang>/`）、**C++ 文档轨**（`docs/cpp/<lang>/`）与**机器人系统**（`docs/common/<lang>/robot-system/`，语言无关、两轨共用）。源树的组织单位是「产品 → 语言」：每个产品目录下再分 `zh/` 与 `en/`。前两轨**页面槽位逐一对称**（各 74 页），顶栏「语言」下拉按路径一一映射；新增页面必须两边同时加，`npm run check:symmetry` 会机械校验。根 `_meta.json` 用 `section-header` 分出三条入口，各轨自己的 `_meta.json` 决定侧栏条目与顺序；标题文案 key 在 `i18n.json`。

Rspress 只认「语言在最前」的目录树（它用第一段路径判定页面语言），所以 `rspress.config.ts` 在启动时调用 `scripts/docs-root.mjs`，把源树拼装成 `.docs-root/<lang>/...` 再交给 Rspress。`.docs-root/` 是构建产物（已 gitignore），**不要手改**；`npm run dev` 会边改边同步。必须是真实拷贝而非符号链接：Rspack 会把模块解析到真实路径，链接会让相对链接算错目录。路由与 URL 与旧布局完全一致（`/python/...`、`/en/python/...`、根 `/`）。

| 路径 | 用途 |
|------|------|
| `docs/python/zh/`、`docs/python/en/` | Python 文档轨（与 `cpp/` 逐路径对称）：`getting-started/`、`usage/`（五个主题章）、`examples/`（21 页）、`reference/`（Robot + 诊断码 + 16 模块 + `skills/` + `services/`）、`troubleshooting.md`、`changelog.md` |
| `docs/cpp/zh/`、`docs/cpp/en/` | C++ 文档轨，槽位与 `python/` 完全相同；内容按 C++ SDK 重写（`Result` / `Future`、request 对象式运动、坐标系缺口等） |
| `docs/common/<lang>/index.mdx` | 站点入口页：`<meta http-equiv="refresh">` 自动跳转到 `/python/`（配合 `theme/HomeRedirect.tsx`） |
| `docs/common/<lang>/getting-started/install/index.md` | 安装总览：两套 SDK + 机器人系统三条线 |
| `docs/common/<lang>/robot-system/` | 机器人系统：`install.md` / `config.md` / `compatibility.md` / `operations.md`，两轨共用 |
| `docs/common/<lang>/_nav.json`、`_meta.json` | 顶栏与全局侧栏 |
| `docs/public/` | 站点静态资源（截图等，按 `/images/...` 引用） |
| `scripts/docs-root.mjs` | 把 `docs/` 拼装成 Rspress 要的 `.docs-root/<lang>/...`，dev 时增量同步 |
| `i18n.json` | 导航等共用文案 |
| `theme/` | 顶栏版本切换器（读 `versions.json`）、Python/C++ 切换器、根入口跳转 |
| `scripts/build-all-versions.mjs` | CI 按 `main` + `v*` 分支拼站 |
| `scripts/build-offline-bundle.mjs` | 由 `doc_build` 生成可双击打开的离线包，并发布 zip 到 `doc_build/downloads/`，见「离线包」 |
| `scripts/offline/` | 离线包的补充样式与运行时（`offline.css`、`offline.js`）、命名规则（`downloads.mjs`）与 zip 写入器（`zip.mjs`） |
| `rspress.config.ts` | 站点配置 |
| `git-commit.md` | Git 提交规范（不进站点） |
| `git-branch.md` | Git 分支管理规范（不进站点） |

两轨内容各自独立成文，同一槽位在两轨讲述各自 SDK 的写法，不共用正文。新增或修改能力、概念、示例时**必须同时改 `python/` 与 `cpp/` 的同名页**，否则对称性校验失败。共享的只有 `common/` 下的首页、`getting-started/install/index.md`（三轨总览）与 `robot-system/`（机器人主机软件，与 SDK 语言无关）。

## 必须遵守

- **双语成对**：新增/修改页面必须同步 `docs/<track>/zh/<path>` 与 `docs/<track>/en/<path>`（共享页在 `docs/common/<lang>/`）；新增侧栏条目同步各语言 `_meta.json`，共用标题写入 `i18n.json`。
- **frontmatter**：每页必填 `title` / `status` / `owner` / `updated`，`title` 与首个 `#` 标题一致；书写规范遵循 `fabot_system/docs/sdk/00-doc-guideline.md`。
- **以真实 API 为准**：类名、方法签名、槽位属性以生效的 `fabot` 包 `.pyi`（路径见上节优先级）为准；禁止凭记忆杜撰接口。
- **版本基线**：站点对应 SDK 1.2.0 开发线（当前 `1.2.0-dev.16`）。改签名或补接口后，用一段 `Robot.mock()` 冒烟验证：把文档里的调用名逐个 `hasattr` 一遍；新增能力模块要在 **两轨**同步 `getting-started/overview.md`、`reference/index.md`、`_meta.json`、槽位表与状态/故障/事件/通道清单。
- **两轨对称**：`docs/python/<lang>/` 与 `docs/cpp/<lang>/` 页面槽位必须一致，`npm run check:symmetry` 会校验；C++ 方法名用 `npm run check:api:cpp` 对生成头校验，Python 用 `npm run check:api`。
- **发布文档用语**：`docs/` 与 `README.md` 的正文、TODO、注释不得出现契约 / Contract YAML、`schemas/` / `src/schemas/`、fabot_system、docgen、adapter 配置模板等内部概念。机器人端软件一律写「机器人系统」或「机器人平台」。公开 API 名称（`adapter` / `has_adapter` / `as_adapter`、Slot、Command、Operation、Channel、Event）可以保留。本文件是仓库维护说明，继续写 fabot_system 作为事实来源。
- **机器人系统页面的事实来源**：命令、参数、默认值与路径以 `fabot-install.sh` / `fabot-uninstall.sh` / `fabot-bootstrap-install.sh` 的 `-h`、`fabot` 各子命令的 `-h`、systemd 单元与 `packaging/boot/include/fabot_layout.hpp` 为准。不写发行流程、签名密钥配置、CI、Docker 镜像与遗留 Deb 细节；不复制内部实现说明。
- **多版本**：`main` 为默认版（URL `/`），顶栏显示 `v<package.json 的 version>(最新)`（当前为 `v1.2.0-dev.16(最新)`）；推进版本时先改 `package.json` 的 `version`。历史版用 `v1.0.0` 这类分支，发布到 `/v1.0.0/`。从已有切换器的 `main` 切分支并 `git push github v1.0.0` 后，CI 才会收录该版本。`versions.json` 列出 `main` 与全部 `v*` 分支，顶栏为 `v<version>(最新)` 与各历史版。本地 `npm run build` 没有历史版目录，点选时提示尚未发布；要本地打开历史版用 `npm run build:versions` + `npm run preview:versions`（汇总产物在 `dist/`）。rspack 持久缓存必须把 `RSPRESS_BASE` 算进 `cacheDigest`，否则下一次构建会沿用上一次的 base，下拉退回「最新」。改 `theme/VersionSelect.tsx` 后注意历史版仍用各自分支里的旧组件，向前兼容的改动需另行下放到版本分支。
- **部署**：Pages 只允许从 `main` 部署（`github-pages` 环境的部署分支规则），所以 `build` / `deploy` 都带 `if: github.ref == 'refs/heads/main'`；推送 `v*` 时由 `refresh-from-main` 作业调度一次 `main` 的运行来重建全部版本。改 workflow 后要把它同步到各个 `v*` 分支（每个分支用的都是自己那份 workflow），否则推该分支仍会按旧逻辑部署并被环境规则拒绝。
- **更新日志**：发版时在 `docs/python/<lang>/changelog.md` 与 `docs/cpp/<lang>/changelog.md` 顶部追加一节，格式为新版本号 + 发布日期 + `新增` / `变更` / `修复` / `兼容性`；只写 SDK 对外可见的变化，破坏性变更必须显式标注。历史版本分支上的更新日志只追加到该版本为止，不回填 `main` 的新版本内容。
- **验证**：改动后运行 `npm run build` 确认无 ERROR 再提交。
- **Git**：无用户明确要求时不要 commit / push。commit 信息（subject / body）用中文；`type` / `scope` 仍英文。见 [`git-commit.md`](git-commit.md)、[`git-branch.md`](git-branch.md)。

## 构建

```bash
npm install
npm run build         # 或 npm run dev 本地预览；同时产出离线包与 doc_build/downloads/ 下的 zip
```

> `build:offline` 保留为 `npm run build` 的别名（离线包已是常规构建的一部分）。

## 离线包

`npm run build` 在站点构建之后接着跑 `scripts/build-offline-bundle.mjs`：把 `doc_build/` 转成离线目录，打成 `offline_build/fabot-sdk-docs-<version>-offline.zip`，并复制到 `doc_build/downloads/`。线上顶栏「下载」→「整站离线包（zip）」就是这个文件，随 Pages 一起发布；所以**离线包不再只是本地产物，构建必须在无 `zip` 命令的环境也能跑通**（已改为 `scripts/offline/zip.mjs` 内置写入器）。

文件名与目录由 `scripts/offline/downloads.mjs` 统一提供：`rspress.config.ts` 用 `builderConfig.source.define` 注入 `__OFFLINE_ZIP_NAME__`（类型在 `theme/env.d.ts`），打包脚本用同一函数命名并清理旧版本的 zip。推进 `package.json` 的 `version` 时两处自动一致，不要在前端手写版本号。

**为什么不能直接压 `doc_build`**：在线站点由 Rspress 的 SPA 运行时接管路由，而 `file://` 下 History API 会被拒绝、`location.pathname` 是磁盘路径，路由匹配不上，直接双击产物里的 `index.html` 只会显示 404。构建产物本身是完整预渲染的 HTML，所以离线包的做法是**去掉 SPA 运行时**，改为静态页面 + `scripts/offline/offline.js` 补回少数交互：

- 图表：预渲染只留空 `<div>`，打包时从同页 `.md` 取回 `mermaid` 源码写进页面，打开后由本地 `mermaid.min.js` 渲染（`static/offline/mermaid.min.js`，来自 `node_modules`，随包分发并记入 `THIRD-PARTY-NOTICES.txt`）。
- 搜索：`search_index.*.json` 在 `file://` 下取不到，改成 `window.__OFFLINE_SEARCH_INDEX__` 的 JS 文件（`static/offline/search-{zh,en}.js`）。
- 其余：代码复制与换行、侧栏分组折叠、移动端抽屉、目录滚动高亮、主题（跨页用 `localStorage` 恢复）。
- 版本下拉在离线包里只有当前版，置灰并标注「离线版」；顶栏也不显示指向自身的离线包下载项（打包时按 `doc-download__item--offline` 摘掉）。

CI 用 `RSPRESS_BASE=/fabot-sdk-docs/` 构建，页面里的站内链接是带前缀的绝对路径。打包脚本按**同一次构建的 `RSPRESS_BASE`** 把这些链接改回相对路径（`siteBase` / `rewriteBaseLinks`），否则 `file://` 下会指向磁盘根。验证时 `RSPRESS_BASE=/fabot-sdk-docs/ npm run build` 与默认根路径构建都要跑一遍，确认离线包里没有残留 `href="/fabot-sdk-docs/...`。

**改动离线包时**：只改 `scripts/offline/` 或 `build-offline-bundle.mjs`，不要改 `doc_build/`（会被下一次构建覆盖）。升级 `mermaid` 后 mermaid 的 UMD 包要仍能在 `file://` 下直接以 `<script>` 加载（当前 10.9.8 无动态 `import()`）。改了页面 DOM 结构要同步 `offline.js` 里依赖的类名（如 `.rp-code-copy-button`、`.rp-sidebar-group`、`.rp-outline__toc`），以及打包脚本里用来去掉「本页 Markdown」与离线下载项的匹配式。

**验证**：脚本会检查全部页面里的相对链接与资源是否存在，缺失会在输出里列出。交付前建议实际解压并双击打开，确认首页、一份含图表的页、英文页都能显示，搜索（Ctrl/Cmd + K）能出结果。
