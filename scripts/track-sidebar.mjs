// 两轨（Python / C++）的侧栏由各轨自己的 _meta.json 生成，标题取页面
// frontmatter 的 title。条目与顺序和改动前一致，且以后加页只改对应目录的
// _meta.json，不用动这个文件。
//
// Rspress 的 themeConfig.sidebar 只接受一份映射，键是路由前缀；语言前缀由
// rspress 归一化时自动加，所以中英四条键都要显式写出。

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(process.cwd(), '.docs-root');

// 读 .md / .mdx 的 frontmatter title，取不到时退回文件名。
function titleOf(file) {
  try {
    const text = fs.readFileSync(file, 'utf8');
    const match = text.match(/^---\s*\n([\s\S]*?)\n---/);
    if (match) {
      const line = match[1].match(/^title:\s*(.+)$/m);
      if (line) {
        return line[1].trim().replace(/^["']|["']$/g, '');
      }
    }
  } catch {
    // 文件不存在时走文件名
  }
  return path.basename(file).replace(/\.(?:md|mdx)$/, '');
}

function resolvePageFile(dir, name) {
  for (const ext of ['.md', '.mdx']) {
    const candidate = path.join(dir, `${name}${ext}`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return path.join(dir, `${name}.md`);
}

function readMeta(dir) {
  const file = path.join(dir, '_meta.json');
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function relRoute(curDir, name, trackRoot) {
  return path
    .relative(trackRoot, path.join(curDir, name))
    .split(path.sep)
    .join('/');
}

// 字符串 = 文件名（不含扩展名）；对象见 _meta.json 的 dir / file 两种写法。
function toSidebarItem(curDir, entry, routeBase, trackRoot) {
  if (typeof entry === 'string') {
    return {
      text: titleOf(resolvePageFile(curDir, entry)),
      link: `${routeBase}/${relRoute(curDir, entry, trackRoot)}.html`,
    };
  }

  if (entry.type === 'section-header') {
    return { sectionHeaderText: entry.label ?? '' };
  }

  if (entry.type === 'dir') {
    const subDir = path.join(curDir, entry.name);
    const subMeta = readMeta(subDir);
    const items = subMeta
      ? subMeta
          .map((e) => toSidebarItem(subDir, e, routeBase, trackRoot))
          .filter(Boolean)
      : [];
    return {
      text: entry.label ?? path.basename(entry.name),
      collapsible: true,
      collapsed: entry.collapsed ?? true,
      items,
    };
  }

  if (entry.type === 'file') {
    return {
      text: titleOf(resolvePageFile(curDir, entry.name)),
      link: `${routeBase}/${relRoute(curDir, entry.name, trackRoot)}.html`,
    };
  }

  return null;
}

// 一条轨：首页 + 按 _meta.json 的 section-header 切出的三段。
function buildTrack(track, lang, routeBase) {
  const trackRoot = path.join(ROOT, lang, track);
  const meta = readMeta(trackRoot);
  if (!meta) return [];

  const sections = [];
  let home = null;
  let current = { label: null, items: [] };
  for (const entry of meta) {
    if (typeof entry === 'object' && entry.type === 'section-header') {
      if (current.items.length || current.label) sections.push(current);
      current = { label: entry.label, items: [] };
      continue;
    }
    if (typeof entry === 'object' && entry.type === 'file' && entry.name === 'index') {
      // 首页单独放在最前，文案取 _meta.json 的 label（首页 / Home），
      // 不取页面 title，否则左栏会显示「Python SDK 文档」这样的长标题。
      home = {
        text: entry.label ?? titleOf(resolvePageFile(trackRoot, 'index')),
        link: `${routeBase}/index.html`,
      };
      continue;
    }
    current.items.push(entry);
  }
  if (current.items.length || current.label) sections.push(current);

  const items = home ? [home] : [];
  for (const section of sections) {
    const built = section.items
      .map((e) => toSidebarItem(trackRoot, e, routeBase, trackRoot))
      .filter(Boolean);
    if (!built.length) continue;
    // 一级分组用 section-header 渲染：不可点击、始终加粗，与改动前的左栏一致。
    items.push({ sectionHeaderText: section.label ?? '' });
    items.push(...built);
  }
  return items;
}

export function buildSidebar() {
  const out = {};
  for (const lang of ['zh', 'en']) {
    const prefix = lang === 'en' ? '/en' : '';
    for (const track of ['python', 'cpp']) {
      out[`${prefix}/${track}/`] = buildTrack(
        track,
        lang,
        `${prefix}/${track}`,
      );
    }
  }
  return out;
}
