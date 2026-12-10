// llms.txt 自定义渲染器：接管 Rspress 内置生成（rspress.config.ts 里 llms.llmsTxt）。
// 解决三件内置管线做不到的事（见 README「LLMS 导出」节）：
//   1. 内置管线硬编码排除站点首页（pureRoutePath === '/'），这里手动补上；
//   2. 站点没有顶栏 nav（只有侧栏），内置管线因此把全部页面落进单一 Others 桶，
//      这里按侧栏信息架构重新分组，分组本身就是给 agent 的路由提示；
//   3. H1 下加摘要块：SDK 版本基线、llms-full 全文快照入口、英文版互链。
// 页面描述来自各页 frontmatter description（优先）或 Rspress 的自动首段提取。
// 链接与内置管线同规则：withSiteOrigin(withBase(path, base), siteOrigin)，
// siteOrigin 缺省（本地构建）时保留 base 相对路径。

// SDK 版本基线读仓库根 package.json，与顶栏版本切换器同源；推进版本时只改一处。
// rspress.config.ts 经 Rspress 打包后 __dirname 不可靠；本文件在仓库 theme/ 下，
// 从 import.meta.url 向上两级即仓库根，与构建时的工作目录无关。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

function sdkVersion() {
  const repoRoot = fileURLToPath(new URL('..', import.meta.url));
  return JSON.parse(readFileSync(`${repoRoot}/package.json`, 'utf8')).version;
}

// 分组规则：routePath 前缀 → 分组标题。未匹配的页面集中收进兜底组，
// 兜底组非空时构建期在 stderr 提示，提醒补充规则而不是悄悄堆进大桶。
const GROUP_RULES_ZH = [
  ['入门', ['/', 'getting-started/']],
  ['Python 文档', ['python/']],
  ['C++ 文档', ['cpp/']],
  ['机器人系统', ['robot-system/']],
  ['运维与迁移', ['troubleshooting', 'changelog']],
];

const GROUP_RULES_EN = [
  ['Getting Started', ['/', 'getting-started/']],
  ['Python Documentation', ['python/']],
  ['C++ Documentation', ['cpp/']],
  ['Robot System', ['robot-system/']],
  ['Operations & Migration', ['troubleshooting', 'changelog']],
];

function groupOf(routePath, lang, rules) {
  // 英文版页面的 routePath 带 /en/ 前缀（zh 是默认语言，无前缀），先剥掉再分组。
  const p = routePath.replace(/^\/en(?=\/|$)/, '');
  for (const [group, prefixes] of rules) {
    if (prefixes.some(x => (x === '/' ? p === '/' : p.startsWith(`/${x}`)))) {
      return group;
    }
  }
  return null;
}

// Rspress 的 withSiteOrigin：siteOrigin 为空时原样返回，否则 new URL(path, origin + '/')。
// base（含多版本前缀）已拼进 path，siteOrigin 是站点根，不含路径。
function absoluteUrl(siteOriginValue, path) {
  if (!siteOriginValue) return path;
  return new URL(path, `${siteOriginValue.replace(/\/$/, '')}/`).href;
}

const SUMMARY_ZH = version => [
  '> fabot 机器人的客户端 SDK 文档索引：Python（wheel 名 fabot-sdk，import 名 fabot）与 C++（发行包 fabot-sdk-cpp，库 libfabot_sdk.so）。',
  `> 本站对应 SDK ${version}。Python 要求 ≥ 3.12；C++ 要求 C++17 与 CMake ≥ 3.24，经 find_package(fabot_sdk) 集成。两套 SDK 同源同版本，不依赖 ROS。`,
  '> 全文快照（全部页面合并为单个 Markdown 文件）：{llmsFull}',
  '> 英文版：{otherLlms}',
].join('\n');

const SUMMARY_EN = version => [
  '> Document index for the fabot robot client SDKs: Python (wheel fabot-sdk, import name fabot) and C++ (archive fabot-sdk-cpp, library libfabot_sdk.so).',
  `> This site documents SDK ${version}. Python requires ≥ 3.12; C++ requires C++17 and CMake ≥ 3.24, consumed via find_package(fabot_sdk). Both SDKs share one version line and do not depend on ROS.`,
  '> Full-text snapshot (all pages merged into a single Markdown file): {llmsFull}',
  '> 中文版: {otherLlms}',
].join('\n');

const HOME_DESC_ZH =
  '站点入口页：HTML 打开后自动跳转到 Python 文档首页；本页 Markdown 保留 SDK 覆盖范围与本站结构，附「一分钟上手」可运行代码（Robot.connect 建立连接、wait_ready 等槽位就绪、读取整机状态并调用 screen 能力）。SDK 与机器人控制面跑在同一台主机上时可省略地址，写成 Robot.connect()。用 AI 读文档：本站提供 llms.txt 索引与 llms-full.txt 全文快照。';
const HOME_DESC_EN =
  'Site entry page: the HTML redirects to the Python documentation home; this Markdown keeps the SDK scope and site structure, with a one-minute runnable quick start (Robot.connect, wait_ready, read whole-robot state, call the screen capability). When the SDK runs on the robot host itself, pass no address — Robot.connect(). Reading with AI: the site provides an llms.txt index and an llms-full.txt snapshot.';

// routePath → 带 base 的 md 路径。首页 routePath 是 '/'，补 index.md。
function pageMdPath(base, routePath) {
  const p = routePath === '/' ? '/index.md' : `${routePath.replace(/\/$/, '')}.md`;
  return `${base.replace(/\/$/, '')}${p}`;
}

function renderLlmsTxt(ctx) {
  const { title, lang, base, siteOrigin, sections } = ctx;
  const isEn = lang === 'en';
  const rules = isEn ? GROUP_RULES_EN : GROUP_RULES_ZH;

  // 内置管线把首页排除在 sections 之外（pureRoutePath === '/' 被跳过），手动补在首页分组最前。
  const home = {
    routePath: '/',
    link: absoluteUrl(siteOrigin, pageMdPath(base, '/')),
    title: isEn ? 'Home' : '首页',
    description: isEn ? HOME_DESC_EN : HOME_DESC_ZH,
  };

  const groups = new Map(rules.map(([name]) => [name, []]));
  const leftovers = [];
  for (const section of sections) {
    for (const page of section.pages) {
      if (page.routePath === '/' || page.routePath === '/en/') continue; // 已手动补
      const group = groupOf(page.routePath, lang, rules);
      if (group) groups.get(group).push(page);
      else leftovers.push(page);
    }
  }
  // 首页条目放「入门 / Getting Started」组的第一条。
  groups.get(rules[0][0]).unshift(home);

  if (leftovers.length) {
    // 兜底组不该长期存在：出现说明有页面落在分组规则之外。
    console.warn(
      `[llms.txt] ${leftovers.length} page(s) outside group rules for lang=${lang}: ` +
        leftovers.map(p => p.routePath).join(', '),
    );
    groups.set(isEn ? 'Other Pages' : '其他页面', leftovers);
  }

  // llms-full 与另一语言的 llms.txt 与本文件同目录（多版本构建时同处一个 base 下）。
  const llmsFull = absoluteUrl(siteOrigin, `${base.replace(/\/$/, '')}/llms-full.txt`);
  const otherLlms = absoluteUrl(
    siteOrigin,
    `${base.replace(/\/$/, '')}/${isEn ? 'llms.txt' : 'en/llms.txt'}`,
  );

  const summary = (isEn ? SUMMARY_EN : SUMMARY_ZH)(sdkVersion())
    .replace('{llmsFull}', llmsFull)
    .replace('{otherLlms}', otherLlms);

  const lines = [`# ${title}`, '', summary];
  for (const [name, pages] of groups) {
    if (!pages.length) continue;
    lines.push('', `## ${name}`, '');
    for (const page of pages) {
      lines.push(`- [${page.title}](${page.link})${page.description ? `: ${page.description}` : ''}`);
    }
  }
  return `${lines.join('\n')}\n`;
}

export { renderLlmsTxt };
