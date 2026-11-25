import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFLINE_DOWNLOAD_DIR, offlineZipName } from './offline/downloads.mjs';
import { writeZip } from './offline/zip.mjs';

// 把 Rspress 的静态构建产物转成「双击 index.html 就能看」的离线包。
//
// 站点在线时由 SPA 运行时接管路由；file:// 下 History API 与路由都不可用，
// 直接双击产物里的 index.html 会落到 404 页。产物本身是完整预渲染的 HTML，
// 因此这里去掉打包器运行时，只补回少数交互（图表、搜索、代码复制、主题），
// 并额外产出一个 zip。
//
// 打包后的 zip 同时复制到 doc_build/downloads/，随站点一起发布——线上顶栏
// 「下载」下拉里的离线包入口指向它（见 theme/DownloadMenu.tsx）。

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(repoRoot, 'doc_build');
const outRoot = path.join(repoRoot, 'offline_build');
const bundleName = 'fabot-sdk-docs-offline';
const stageDir = path.join(outRoot, bundleName);
const assetsDir = path.join(repoRoot, 'scripts/offline');
// 站点构建时用的 base（CI 上是 /fabot-sdk-docs/，本地是 /）；
// 构建产物里的站内链接会带这个前缀，离线包里必须还原成相对路径
const siteBase = (process.env.RSPRESS_BASE ?? '/').replace(/\/$/, '');

function readPackageVersion() {
  try {
    const pkg = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
    return pkg.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function walk(dir) {
  const entries = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      entries.push(...walk(full));
    } else {
      entries.push(full);
    }
  }
  return entries;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// HTML 文件相对站点根的路径，交给页面里的脚本拼 static/ 资源地址
function rootPrefix(file) {
  const rel = path.relative(stageDir, file).split(path.sep);
  rel.pop();
  return rel.length ? '../'.repeat(rel.length) : '';
}

function mermaidSourcesFor(file) {
  const mdPath = file.replace(/\.html$/, '.md');
  if (!existsSync(mdPath)) {
    return [];
  }
  const md = readFileSync(mdPath, 'utf8');
  const sources = [];
  const re = /```mermaid[^\n]*\n([\s\S]*?)```/g;
  let match;
  while ((match = re.exec(md)) !== null) {
    sources.push(match[1].replace(/\s+$/, ''));
  }
  return sources;
}

// 预渲染时图表只留下一个空 div；用同页 Markdown 的 mermaid 源码填回去，
// 打开页面后由离线运行时渲染成 SVG。
function injectDiagramSources(html, file) {
  const articleStart = html.indexOf('<div class="rp-doc rspress-doc">');
  if (articleStart < 0) {
    return html;
  }
  const articleEnd = html.indexOf('<footer class="rp-doc-footer', articleStart);
  const end = articleEnd < 0 ? html.length : articleEnd;
  const sources = mermaidSourcesFor(file);
  if (!sources.length) {
    return html;
  }

  let index = 0;
  const body = html.slice(articleStart, end).replace(/<div><\/div>/g, (placeholder) => {
    if (index >= sources.length) {
      return placeholder;
    }
    const source = sources[index];
    index += 1;
    return `<div class="offline-mermaid"><pre class="offline-mermaid__source">${escapeHtml(source)}</pre></div>`;
  });

  if (index !== sources.length) {
    console.warn(`  ! ${path.relative(stageDir, file)}: ${sources.length} 个图表，只填回 ${index} 个`);
  }

  return html.slice(0, articleStart) + body + html.slice(end);
}

// 目录型链接（./ 与 ..）在 file:// 下要显式指向 index.html
function fixDirectoryLinks(html) {
  return html.replace(/(href|src)="([^"]*)"/g, (match, attr, value) => {
    if (/^(?:[a-z]+:|\/\/|#|mailto:)/i.test(value) || value === '') {
      return match;
    }
    if (value.endsWith('/')) {
      return `${attr}="${value}index.html"`;
    }
    if (value === '..') {
      return `${attr}="../index.html"`;
    }
    if (value === '.') {
      return `${attr}="./index.html"`;
    }
    return match;
  });
}

// 站内绝对地址（/fabot-sdk-docs/foo/bar.html）换成相对当前页的地址。
// base 为 / 时构建脚本已把链接改成相对路径，这里不需要处理；
// CI 用 /fabot-sdk-docs/ 构建，HTML 里仍是绝对路径，file:// 下会指向磁盘根。
function toRelativeUrl(file, urlPath) {
  const cut = urlPath.search(/[?#]/);
  const suffix = cut >= 0 ? urlPath.slice(cut) : '';
  const pathPart = (cut >= 0 ? urlPath.slice(0, cut) : urlPath).replace(/^\//, '');
  // 目录（含空路径）落到该目录的 index.html
  const targetRel =
    pathPart === '' || pathPart.endsWith('/') ? `${pathPart}index.html` : pathPart;
  let rel = path
    .relative(path.dirname(file), path.join(stageDir, targetRel))
    .split(path.sep)
    .join('/');
  if (!rel.startsWith('.')) {
    rel = `./${rel}`;
  }
  return `${rel}${suffix}`;
}

function rewriteBaseLinks(html, file) {
  if (!siteBase) {
    return html;
  }
  return html.replace(/(href|src)="([^"]*)"/g, (match, attr, value) => {
    if (value !== siteBase && !value.startsWith(`${siteBase}/`)) {
      return match;
    }
    return `${attr}="${toRelativeUrl(file, value.slice(siteBase.length))}"`;
  });
}

// 离线包自己就是那个 zip，包内不再保留指向自身的下载项
function stripOfflineDownload(html) {
  return html.replace(
    /<li>(?:(?!<\/li>)[\s\S])*?doc-download__item--offline(?:(?!<\/li>)[\s\S])*?<\/li>/g,
    '',
  );
}

function transformHtml(file, stats) {
  let html = readFileSync(file, 'utf8');
  const prefix = rootPrefix(file);

  // 1. 去掉 SPA 运行时与只会造成 404 的语言跳转脚本
  const before = html.length;
  html = html.replace(/<link[^>]*rel="(?:preload|modulepreload)"[^>]*>\s*/g, '');
  html = html.replace(/<script[^>]*src="[^"]*\/static\/js\/[^"]*"[^>]*><\/script>\s*/g, '');
  html = html.replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*?rspress-visited(?:(?!<\/script>)[\s\S])*?<\/script>\s*/g, '');
  stats.removedBytes += before - html.length;

  // 2. 绝对站内链接改成相对路径，注入离线样式与运行时
  html = rewriteBaseLinks(html, file);
  const assets = [
    `<link rel="stylesheet" href="${prefix}static/offline/offline.css">`,
    `<script defer src="${prefix}static/offline/offline.js"></script>`,
  ].join('\n');
  html = html.replace('</head>', `${assets}\n</head>`);
  html = html.replace('<html ', `<html data-offline-root="${prefix}" `);

  // 3. 图表占位补源码、目录链接补 index.html、去掉离线包自身的下载项
  html = injectDiagramSources(html, file);
  html = fixDirectoryLinks(html);
  html = stripOfflineDownload(html);

  // 404 页没有对应的 Markdown 产物，去掉「本页 Markdown」避免死链
  if (!existsSync(file.replace(/\.html$/, '.md'))) {
    html = html.replace(
      /<li><a class="doc-download__item" href="[^"]*\.md" download="[^"]*">[^<]*<\/a><\/li>/g,
      '',
    );
  }

  writeFileSync(file, html);
}

// 搜索索引改成普通 JS 文件：file:// 下 fetch/XHR 读本地文件会被拦截
function writeSearchIndex(srcFile, destFile, lang) {
  const entries = JSON.parse(readFileSync(srcFile, 'utf8'));
  const payload = `window.__OFFLINE_SEARCH_INDEX__ = ${JSON.stringify(entries)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')};\n`;
  mkdirSync(path.dirname(destFile), { recursive: true });
  writeFileSync(destFile, payload);
  console.log(`  search index ${lang}: ${entries.length} pages`);
}

function copyStatic(stats) {
  const cssDir = path.join(srcDir, 'static/css');
  if (existsSync(cssDir)) {
    const dest = path.join(stageDir, 'static/css');
    mkdirSync(dest, { recursive: true });
    for (const name of readdirSync(cssDir)) {
      cpSync(path.join(cssDir, name), path.join(dest, name));
      stats.copiedAssets += 1;
    }
  }

  const offlineDest = path.join(stageDir, 'static/offline');
  mkdirSync(offlineDest, { recursive: true });
  for (const name of ['offline.css', 'offline.js']) {
    cpSync(path.join(assetsDir, name), path.join(offlineDest, name));
  }
  const mermaidSrc = path.join(repoRoot, 'node_modules/mermaid/dist/mermaid.min.js');
  if (!existsSync(mermaidSrc)) {
    throw new Error('缺少 node_modules/mermaid/dist/mermaid.min.js，请先 npm install');
  }
  cpSync(mermaidSrc, path.join(offlineDest, 'mermaid.min.js'));

  const searchDir = path.join(srcDir, 'static');
  const searchFiles = readdirSync(searchDir).filter((name) => /^search_index\.(zh|en)\./.test(name));
  for (const name of searchFiles) {
    const lang = name.includes('.en.') ? 'en' : 'zh';
    writeSearchIndex(
      path.join(searchDir, name),
      path.join(offlineDest, `search-${lang}.js`),
      lang,
    );
  }
}

function writeReadme(version) {
  const readme = `Fabot SDK 文档 · 离线包 v${version}
=====================================

这是 fabot SDK 与机器人系统用户文档的静态副本，不依赖网络，也不需要本地服务器。

打开方式
--------
1. 解压整个压缩包（不要只解压单个网页）。
2. 双击根目录的 index.html，用 Chrome / Edge / Firefox / Safari 打开。

说明
----
- 中文在根目录，英文在 en/ 目录，右上角可切换。
- 顶栏「搜索」（或 Ctrl/Cmd + K）在包内全文检索，不需要联网。
- 「下载」下拉可以直接保存当前页 Markdown（.md）或全站 Markdown。
  你手上的这个包就是站点上的「整站离线包」，包内不再重复提供下载项。
- 版本下拉仅含打包时的这一版；历史版本请访问在线站点。
- 图表在页面打开后由本地脚本渲染，首次打开含图表的页面会有短暂延迟。
- 部分旧版浏览器会限制 file:// 下的本地脚本读取，若页面元素不完整，
  请改用 Chrome / Edge 最新版，或把解压目录用任意静态服务器托管。
- 站内搜索索引与图表脚本都在 static/offline/ 下，可随包复制。

English
-------
This is an offline copy of the Fabot SDK documentation. Unzip the whole archive
and open index.html in a modern browser — no server or network access needed.
Chinese pages live at the root, English pages under en/. Search (Ctrl/Cmd + K)
and the diagram renderer work fully offline.
`;
  writeFileSync(path.join(stageDir, 'README.txt'), readme);
}

function writeNotices() {
  const notices = `Third-party notices
===================

This bundle embeds the following third-party software:

Mermaid
  Version: 10.9.8
  Copyright (c) 2014-present Knut Sveidqvist
  License: MIT
  Source: https://github.com/mermaid-js/mermaid
  File: static/offline/mermaid.min.js

Rspress
  The page markup and stylesheet are generated by Rspress v2 (MIT).
  Copyright (c) Rspress contributors
  Source: https://github.com/web-infra-dev/rspress
`;
  writeFileSync(path.join(stageDir, 'THIRD-PARTY-NOTICES.txt'), notices);
}

// 逐页检查包内相对链接与资源是否都能落地，避免交付一个点开是空白的包
function verifyLocalLinks() {
  const htmlFiles = walk(stageDir).filter((file) => file.endsWith('.html'));
  const missing = new Map();
  let checked = 0;

  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    const re = /(?:href|src)="([^"]+)"/g;
    let match;
    while ((match = re.exec(html)) !== null) {
      const value = match[1];
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|data:)/i.test(value) || value === '') {
        continue;
      }
      const clean = value.split('#')[0].split('?')[0];
      if (!clean) {
        continue;
      }
      const target = path.resolve(path.dirname(file), decodeURIComponent(clean));
      checked += 1;
      if (!existsSync(target)) {
        const key = path.relative(stageDir, parsePath(target));
        if (!missing.has(key)) {
          missing.set(key, 0);
        }
        missing.set(key, missing.get(key) + 1);
      }
    }
  }

  function parsePath(absolute) {
    return absolute.startsWith(stageDir) ? absolute : path.join(stageDir, '__outside__');
  }

  console.log(`  checked ${checked} local links across ${htmlFiles.length} pages`);
  if (missing.size) {
    console.warn(`  ! ${missing.size} missing targets:`);
    for (const [target, count] of [...missing.entries()].slice(0, 20)) {
      console.warn(`    ${target} (${count}x)`);
    }
  }
  return missing.size === 0;
}

function assertCleanBuild() {
  if (!existsSync(path.join(srcDir, 'index.html'))) {
    console.error('未找到 doc_build/index.html，请先运行 npm run build');
    process.exit(1);
  }
  const leftover = walk(srcDir).filter((file) => file.endsWith('.html'));
  if (!leftover.length) {
    console.error('doc_build 里没有 HTML，请先运行 npm run build');
    process.exit(1);
  }
}

function makeZip(version) {
  const zipName = offlineZipName(version);
  const zipPath = path.join(outRoot, zipName);
  if (existsSync(zipPath)) {
    rmSync(zipPath);
  }
  // 包内路径统一带顶层目录名，解压后是一个完整目录，不会散落在当前目录
  // （zip 里的路径相对 outRoot，stageDir 正好是 outRoot 的直接子目录）
  const entries = walk(stageDir)
    .map((file) => path.relative(outRoot, file).split(path.sep).join('/'))
    .sort();
  try {
    writeZip(outRoot, zipPath, entries);
  } catch (error) {
    console.error(`打包 zip 失败：${error.message}`);
    console.error(`产物目录仍在 ${stageDir}`);
    return null;
  }
  return zipPath;
}

// 把打好的 zip 复制进站点产物，随 Pages 一起发布；线上顶栏下载项指向它
function publishZip(zipPath, version) {
  const destDir = path.join(srcDir, OFFLINE_DOWNLOAD_DIR);
  mkdirSync(destDir, { recursive: true });
  const current = offlineZipName(version);
  // 版本号推进后旧名的 zip 会残留在产物里，一并清掉，避免部署出无引用的历史包
  for (const name of readdirSync(destDir)) {
    if (name !== current && /^fabot-sdk-docs-.*-offline\.zip$/.test(name)) {
      rmSync(path.join(destDir, name));
    }
  }
  const dest = path.join(destDir, current);
  cpSync(zipPath, dest);
  console.log(`  已发布 ${path.relative(repoRoot, dest)}`);
  return dest;
}

function directorySize(dir) {
  return walk(dir).reduce((sum, file) => sum + statSync(file).size, 0);
}

function main() {
  assertCleanBuild();
  const version = readPackageVersion();

  console.log(`准备离线包（源：doc_build，版本 v${version}）`);
  rmSync(stageDir, { recursive: true, force: true });
  mkdirSync(stageDir, { recursive: true });

  const stats = { removedBytes: 0, copiedAssets: 0 };

  // 复制除打包器 JS、内部索引与已发布的 zip 之外的所有产物
  for (const file of walk(srcDir)) {
    const rel = path.relative(srcDir, file).split(path.sep).join('/');
    if (rel.startsWith('static/js/')) {
      continue;
    }
    // 上一轮发布进 doc_build/downloads/ 的 zip 不能再被收进离线包。
    // 本次的 zip 在下面生成后才放进 downloads/。
    if (rel.startsWith(`${OFFLINE_DOWNLOAD_DIR}/`)) {
      continue;
    }
    if (rel === 'versions.json') {
      continue;
    }
    if (/^static\/search_index\./.test(rel)) {
      continue;
    }
    const dest = path.join(stageDir, rel);
    mkdirSync(path.dirname(dest), { recursive: true });
    cpSync(file, dest);
  }

  copyStatic(stats);

  const htmlFiles = walk(stageDir).filter((file) => file.endsWith('.html'));
  for (const file of htmlFiles) {
    transformHtml(file, stats);
  }
  console.log(`  处理 ${htmlFiles.length} 个页面`);

  writeReadme(version);
  writeNotices();

  const ok = verifyLocalLinks();
  const size = directorySize(stageDir);
  console.log(`  离线目录 ${(size / 1024 / 1024).toFixed(1)} MB`);

  const zipPath = makeZip(version);
  if (zipPath) {
    publishZip(zipPath, version);
    const zipSize = statSync(zipPath).size;
    console.log(`\n完成：${path.relative(repoRoot, zipPath)}（${(zipSize / 1024 / 1024).toFixed(1)} MB）`);
    console.log(`解压后双击 ${bundleName}/index.html 即可离线浏览`);
  }
  if (!ok) {
    process.exitCode = 1;
  }
}

main();
