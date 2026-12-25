# fabot_sdk_docs

fabot SDK（Python wheel `fabot-sdk` 与 C++ 归档 `fabot-sdk-cpp`）与机器人系统的用户文档仓库，使用 [Rspress](https://rspress.rs/) 构建中英双语静态站点。

- 范围：SDK 用户面（应用侧如何连接、控制、监控机器人），以及机器人主机上那套软件（**机器人系统**）的安装、配置与现场运维。
- 不覆盖：机器人系统内部设计、发行流程与 CI 细节。

## 目录结构

```text
docs/                          # 源树：先分产品，再分语言
├── python/                    # Python 文档轨（与 cpp/ 逐路径对称）
│   ├── zh/                    #   中文（默认语言，URL 无前缀）
│   │   ├── getting-started/   #     overview · requirements · install · quickstart
│   │   ├── usage/             #     basics / data / diagnostics / configuration / testing
│   │   ├── examples/          #     21 页，按能力分页
│   │   ├── reference/         #     Robot + 诊断码 + 16 模块 + skills/ + services/
│   │   ├── troubleshooting.md
│   │   └── changelog.md
│   └── en/                    #   英文（URL 前缀 /en/），74 页槽位与 zh/ 一一对应
├── cpp/                       # C++ 文档轨（槽位与 python/ 完全相同，各 74 页）
│   ├── zh/
│   └── en/
├── common/                    # 两轨共用的站点页
│   ├── zh/
│   │   ├── index.mdx          #   站点入口页：自动跳转到 Python 文档首页
│   │   ├── getting-started/   #   安装总览（两套 SDK + 机器人系统）
│   │   └── robot-system/      #   机器人系统（install · config · compatibility · operations）
│   └── en/                    #   页面路径与 zh/ 一一对应
└── public/                    # 站点静态资源
```

**Rspress 要的是语言优先的目录树**（它用第一段路径判定页面语言）。`rspress.config.ts` 启动时调用 `scripts/docs-root.mjs`，把上面的源树拼装成 `.docs-root/<lang>/python|common 内容` 再交给 Rspress；`.docs-root/` 是构建产物（已 gitignore），**不要手改**。`npm run dev` 会在改源文件时增量同步，所以日常仍只编辑 `docs/`。必须是真实拷贝而非符号链接：Rspack 会把模块解析到真实路径，链接会让相对链接算错目录。拼装后的路由与旧布局完全一致——`/`、`/python/...`、`/cpp/...`、`/robot-system/...`，英文加 `/en/` 前缀。根入口 `/`（与 `/en/`）由 `docs/common/<lang>/index.mdx` 的 `<meta http-equiv="refresh">` 加 `theme/HomeRedirect.tsx` 自动跳转到 Python 文档首页 `/python/`，侧栏则回到各轨自己的首页。

**两轨完全对称**：`docs/python/<lang>/` 与 `docs/cpp/<lang>/` 的页面槽位逐一对应（各 74 页），顶栏「语言」下拉按路径一一跳转。内容各自按该 SDK 重写，不是复制：C++ 侧讲 `Result` / `Future`、request 对象式运动接口、坐标系缺口等差异；Python 侧是既有的 `fabot.Robot` 写法。机器人系统不属于任一 SDK，单独放在 `common/<lang>/robot-system/`，两轨共用。`npm run check:symmetry` 会校验两轨路径集合完全相等。

## 多语言约定

- 默认语言中文（`zh`），放在 `docs/<track>/zh/<path>`；英文为 `docs/<track>/en/<path>`。共享页在 `docs/common/{zh,en}/`。
- 新增/修改页面必须双语成对；顶栏与侧栏维护在各语言目录的 `_nav.json` / `_meta.json`（共享页的在 `docs/common/<lang>/`），共用文案在根目录 `i18n.json`。

## 书写规范

- 每页顶部必须有 YAML frontmatter：`title` / `status` / `owner` / `updated`。
- 遵循 CommonMark/GFM，代码围栏标注语言，术语与已发布 API 一致；能力模块页按八段式组织：模块概述 → API 总览 → 方法 → 通道 → 事件 → 异常 → 状态 → 资源。
- 提示块使用 Rspress 容器语法（`:::note` / `:::warning`），流程图使用 `mermaid` 代码围栏。
- 接口拼写以已安装的 `fabot` 包（含 `.pyi`）为准；禁止凭记忆杜撰接口。

## 本地构建

需要 Node.js `^20.19 || >=22.12`。

```bash
npm install

npm run dev       # 本地预览（含热重载），右上角切换语言
npm run check:api      # 校验 Python 文档里的 robot.<slot>.<method> 在当前 SDK 上都存在
npm run check:api:cpp  # 校验 C++ 文档里的方法名在生成头中都存在
npm run check:symmetry # 校验 python/ 与 cpp/ 两轨页面槽位完全对称
npm run build     # 只构建，输出 doc_build/（中文无前缀，英文在 en/），不启动服务
npm run preview   # 用本地 HTTP 服务预览已构建的 doc_build/
npm run serve     # 构建 + 预览一步到位（要验证下载用这个）
```

`npm run build` 属于一次性任务，跑完就退出，这是预期行为；要访问站点请再执行 `npm run preview`，或直接用 `npm run serve`。

构建会把 CSS/JS 写成相对路径，可以直接打开 `doc_build/index.html` 看排版。搜索、客户端路由和语言自动跳转仍建议用 `npm run dev` 或 `npm run preview`。

## 导出与下载

顶栏「下载」下拉有两类入口。

**软件发行物**：第一项「机器人系统与 SDK 安装包」链到[软件交付平台](https://app.five-ages.ai/downloads#p=0eec0050-0430-4e36-acb4-627be7bdd6ed)，按版本与通道列出整机发行 zip、SDK wheel 与运控交付包。这是给现场装机用的，开发与预览环境也会显示；换产品或改产品页只改 `theme/DownloadMenu.tsx` 顶部的 `RELEASE_PORTAL_URL`。

**文档导出**：构建会为每个页面额外生成 Markdown，并输出全站汇总文件，共四个入口：

- 本页 Markdown：当前页面的 `.md`，随当前路由变化。
- 全站 Markdown：`llms-full.txt`，全站内容合并为单个文件（英文为 `en/llms-full.txt`）。
- 全站索引：`llms.txt`，按站点信息架构分组列出全部页面与一段摘要（英文为 `en/llms.txt`）。
- 整站离线包：`downloads/fabot-sdk-docs-<version>-offline.zip`，解压后双击 `index.html` 即可离线浏览（见下节）。

这些文件由 `rspress.config.ts` 中的 `llms: true` 生成，`llms.txt` 的组装由 `theme/llmsRenderer.mjs` 接管（内置管线会把首页漏掉、全部页面落进单一 Others 桶，且没有摘要；渲染器负责补收首页、按「入门 / Python 文档 / C++ 文档 / 机器人系统 / 运维与迁移」分组、在 H1 下写摘要块——SDK 版本基线读 `package.json`，并给出 `llms-full.txt` 与英文版入口）。`llms.txt` 条目的描述取各页 frontmatter 的 `description`（没有时回退到 Rspress 的自动首段提取），所以**内容以条目列表或表格开头的页面（全部 API 参考页）必须手写 `description`**，否则条目没有描述。frontmatter `description` 含半角「冒号+空格」时必须用双引号包裹整行，否则 YAML 解析会静默失败（整份 frontmatter 丢失、标题回退为空）。链接是绝对 URL，来自 `rspress.config.ts` 的 `siteOrigin`。`docs/public/robots.txt` 里声明了这四个文件供爬虫与 agent 发现。

下拉入口在 `theme/DownloadMenu.tsx`，样式在 `theme/download-menu.css`。下拉项的文案 key 在 `i18n.json`（`downloadRelease` / `downloadPage` / `downloadFull` / `downloadIndex` / `downloadOffline`）。

首页「用 AI 读这份文档」一节放了两张提示词卡片（索引 / 全文），组件是 `theme/LlmsPrompt.tsx`，基于 Rspress 内置的 `Prompt`（复制按钮、已复制反馈、折叠均由内置组件提供）。提示词正文来自 `i18n.json` 的 `llmsPrompt*` 键，`{{url}}` 由组件按当前语言替换；地址写死发布根 `https://fabot-sdk.github.io/fabot-sdk-docs`，因为本地构建的 `base` 是 `/`，用它拼出来的地址线上不存在。新增提示词卡片只需在 `.mdx` 页面 import `{ LlmsPrompt } from '@theme'` 后写 `<LlmsPrompt file="llms.txt" />`——**必须是 `.mdx`**：Rspress 对 `.md` 按纯 Markdown 编译，其中的组件标签会被当普通 HTML 原样输出。首页源文件方因此是 `index.mdx`；路由与导出的 `index.md` 名由 routePath 推导，与源扩展名无关。

文档导出的 Markdown 文件**只在构建阶段生成**：`npm run dev` 无法下载（开发服务器会把 `.md`、`llms*.txt` 等未知路径回退成 HTML 页面，浏览器随即报「无法从网站上读取文件」），此时下拉里对这三项显示提示文案。要本地验证下载，请用 `npm run serve`（等价于 `npm run build` + `npm run preview`）。

## 离线包

`npm run build` 在构建完站点后，把 `doc_build/` 转成可双击打开的离线副本，打成 `offline_build/fabot-sdk-docs-<version>-offline.zip`，并复制一份到 `doc_build/downloads/`。线上顶栏「下载」→「整站离线包（zip）」指向 `downloads/fabot-sdk-docs-<version>-offline.zip`，由 Pages 随站点一起发布。离线包文件名与发布目录由 `scripts/offline/downloads.mjs` 统一提供，`rspress.config.ts` 用构建期常量把文件名注入前端（`__OFFLINE_ZIP_NAME__`，类型声明在 `theme/env.d.ts`），所以推进 `package.json` 的 `version` 后无需改组件。

**为什么不能直接压 `doc_build`**：在线站点由 Rspress 的 SPA 运行时接管路由，而 `file://` 下 History API 会被拒绝、`location.pathname` 是磁盘路径，路由匹配不上，直接双击产物里的 `index.html` 只会显示 404。构建产物本身是完整预渲染的 HTML，所以离线包的做法是**去掉 SPA 运行时**，改为静态页面 + `scripts/offline/offline.js` 补回少数交互：

- 图表：预渲染只留空 `<div>`，打包时从同页 `.md` 取回 `mermaid` 源码写进页面，打开后由本地 `mermaid.min.js` 渲染（`static/offline/mermaid.min.js`，来自 `node_modules`，随包分发并记入 `THIRD-PARTY-NOTICES.txt`）。
- 搜索：`search_index.*.json` 在 `file://` 下取不到，改成 `window.__OFFLINE_SEARCH_INDEX__` 的 JS 文件（`static/offline/search-{zh,en}.js`）。
- 其余：代码复制与换行、侧栏分组折叠、移动端抽屉、目录滚动高亮、主题（跨页用 `localStorage` 恢复）。
- 版本下拉在离线包里只有当前版，置灰并标注「离线版」；顶栏也不再显示指向自身的离线包下载项。

CI 用 `RSPRESS_BASE=/fabot-sdk-docs/` 构建，页面里的站内链接是带前缀的绝对路径；打包脚本会按同一次构建的 `RSPRESS_BASE` 把它们改回相对路径（`siteBase`），本地根路径构建则本来就是相对路径。zip 用 `scripts/offline/zip.mjs` 写出，不依赖系统 `zip` 命令，文件名固定时间戳，同样的输入产出同样的字节。

**改动离线包时**：只改 `scripts/offline/` 或 `build-offline-bundle.mjs`，不要改 `doc_build/`（会被下一次构建覆盖）。升级 `mermaid` 后 mermaid 的 UMD 包要仍能在 `file://` 下直接以 `<script>` 加载（当前 10.9.8 无动态 `import()`）。改了页面 DOM 结构要同步 `offline.js` 里依赖的类名（如 `.rp-code-copy-button`、`.rp-sidebar-group`、`.rp-outline__toc`），以及打包脚本里用来去掉「本页 Markdown」与离线下载项的匹配式（`doc-download__item--offline`）。

**验证**：脚本会检查全部页面里的相对链接与资源是否存在，缺失会在输出里列出。交付前建议实际解压并双击打开，确认首页、一份含图表的页、英文页都能显示，搜索（Ctrl/Cmd + K）能出结果。

推送到 GitHub `main` 或 `v*` 后由 Actions 发布到 [GitHub Pages](https://fabot-sdk.github.io/fabot-sdk-docs/)。仓库 Settings → Pages → Source 选 **GitHub Actions**。

## 多版本（按分支）

- `main`：当前默认版，路径为 `/`（线上即站点根），顶栏显示为 `v<package.json 的 version>(最新)`，例如 `v1.2.0-dev.19(最新)`。
- `v1.0.0`、`v1.0.2`、`v1.1.0` 等：历史版，路径为 `/v1.0.0/`、`/v1.0.2/`、`/v1.1.0/`，顶栏显示分支名。
- 推进到新版本时，先改 `package.json` 的 `version`（顶栏「最新」随之变化），再从改版前的提交切出版本分支；从已包含版本切换器的 `main` 切出版本分支后再推送，CI 才会把它编进站点：

```bash
git branch v1.0.0
git push github v1.0.0
```

推送 `main` 时会重建**全部**版本再部署；推送 `v*` 会触发一次 `main` 的重建，把新版本编进站点后统一发布（`main` 与 `v*` 都发布在同一个 Pages 站点，部署只从 `main` 发起）。本地 `npm run build` / `npm run preview` 会写出 `versions.json`，顶栏列出 `v<version>(最新)` 以及每个 `v*` 分支（例如 `v1.2.0-dev.19(最新)`、`v1.1.0`、`v1.0.2`）。单版本构建没有历史版目录，点选时提示「该版本文档尚未发布」。

要在本地预览全部版本与版本切换，用多版本汇总构建：

```bash
npm run build:versions      # 按分支逐个构建并汇总到 dist/（每个版本会执行 npm ci，较慢）
npm run preview:versions    # 预览 dist/，顶栏可切到各历史版本
```

切换版本时会尽量停留在同名页面；目标版本没有该页面（例如新增的更新日志在冻结版里不存在）则回退到该版本首页。

## 仓库维护

- Git 提交规范：[`git-commit.md`](git-commit.md)
- Git 分支管理规范：[`git-branch.md`](git-branch.md)
