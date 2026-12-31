import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { defineConfig } from '@rspress/core';
import mermaid from 'rspress-plugin-mermaid';
import { renderLlmsTxt } from './theme/llmsRenderer.mjs';
import { offlineZipName } from './scripts/offline/downloads.mjs';
import { buildSidebar } from './scripts/track-sidebar.mjs';
import { assembleDocsRoot, DOCS_ROOT_DIR } from './scripts/docs-root.mjs';
import {
  maybeRunSplitBuild,
  splitBuildOverrides,
} from './scripts/rspress-build-passes.mjs';

// 源文档按 docs/<产品>/<语言>/ 组织，Rspress 只认语言在最前的目录树，
// 所以每次启动 dev / build 都先把源树拼装到 .docs-root/（见 scripts/docs-root.mjs）。
assembleDocsRoot();

// 生产构建拆成 HTML / Markdown 两趟，避免单进程峰值内存被 CI 容器杀掉。
// 子进程带 FABOT_DOCS_BUILD_PASS，这里直接返回；外层在两趟完成后 process.exit。
maybeRunSplitBuild();

const splitBuild = splitBuildOverrides();

// 离线包文件名由 package.json 的 version 决定，打包脚本按同一规则命名并放进
// 构建产物的 downloads/，顶栏「下载」下拉据此链接（见 theme/DownloadMenu.tsx）。
function offlineZipFileName(): string {
  const pkg = JSON.parse(readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  return offlineZipName(pkg.version || '0.0.0');
}

export default defineConfig({
  root: DOCS_ROOT_DIR,
  // GitHub Pages 项目站：https://fabot-sdk.github.io/fabot-sdk-docs/
  base: process.env.RSPRESS_BASE ?? '/',
  // 多版本汇总产物在 dist/，用 `npm run preview:versions` 预览
  outDir: splitBuild.outDir ?? process.env.RSPRESS_OUT_DIR ?? 'doc_build',
  // 顶层 title 只能用语言中立的文案：Rspress 用它作为每页 <title> 后缀与 llms.txt 标题，
  // 写成中文会让英文站也带中文后缀。各语言的完整名称放在 locales 里。
  title: 'Fabot SDK',
  lang: 'zh',
  locales: [
    {
      lang: 'zh',
      label: '简体中文',
      title: 'Fabot SDK 文档',
      description: 'Fabot 机器人软件平台 SDK 使用文档（Python 与 C++）',
    },
    {
      lang: 'en',
      label: 'English',
      title: 'Fabot SDK Docs',
      description: 'Fabot robot software platform SDK documentation (Python and C++)',
    },
  ],
  // 发布地址：让 llms.txt / llms-full.txt 里的链接是绝对 URL（llms.txt 规范建议），
  // 也用于规范化页面内的外部引用。不带尾斜杠。
  siteOrigin: 'https://fabot-sdk.github.io',
  // 构建时额外输出每页 Markdown、llms.txt 与 llms-full.txt（下载入口见 theme/DownloadMenu.tsx）。
  // llmsTxt 渲染器接管 llms.txt 的组装：补收首页、按站点信息架构分组、加摘要块，
  // 见 theme/llmsRenderer.mjs。
  llms:
    splitBuild.llms === false
      ? false
      : {
          llmsTxt: renderLlmsTxt,
        },
  themeConfig: {
    // 下载入口放在顶栏，关闭内置在 H1 下的 LLMS UI
    llmsUI: false,
    // 显式侧栏会接管自动生成（auto-nav-sidebar 检测到 sidebar 就跳过）。
    // 键是路由前缀；rspress 归一化时会按语言加 /en 前缀，两条轨各一套三章结构。
    sidebar: buildSidebar(),
  },
  builderConfig: {
    // 顶栏下载项需要离线包文件名；用构建期常量注入，前端不读配置也不猜版本
    source: {
      define: {
        __OFFLINE_ZIP_NAME__: JSON.stringify(offlineZipFileName()),
      },
    },
    performance: {
      buildCache: {
        // base 来自环境变量，rspress.config.ts 内容不变时不会让持久缓存失效，
        // 否则下一次 `npm run build` 会沿用上一次的 /v1.0.0/ 等 base
        cacheDigest: [process.env.RSPRESS_BASE ?? '/'],
      },
    },
  },
  plugins: [mermaid()],
  ...(splitBuild.ssg !== undefined ? { ssg: splitBuild.ssg } : {}),
});
