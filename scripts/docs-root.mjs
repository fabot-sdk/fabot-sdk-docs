import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 源文档按「产品 × 语言」组织：
//
//   docs/python/<lang>/    Python 文档轨
//   docs/cpp/<lang>/       C++ 文档轨（与 python/ 逐路径对称）
//   docs/common/<lang>/    两轨共用的首页、安装总览与机器人系统页面
//   docs/public/           站点静态资源
//
// Rspress 只认得「语言在最前」的目录树（docs/<lang>/...），它用第一段路径
// 判定页面语言。所以构建前把这个源树拼装成 .docs-root/<lang>/...，
// 路由、链接与 i18n 行为和旧布局完全一致。
//
// 必须是真实拷贝而不是符号链接：Rspack 会把模块解析到真实路径，链接到
// docs/ 之外的页面在做相对链接换算时会落到错误的目录（试过，构建报死链）。
// 目录本身已加入 .gitignore，随每次构建重建，不要手改。

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DOCS_DIR = path.join(repoRoot, 'docs');
export const DOCS_ROOT_DIR = path.join(repoRoot, '.docs-root');

const LANGS = ['zh', 'en'];
const TRACKS = ['python', 'cpp'];

// 每个语言目录由「各轨的该语言目录」+「common 的该语言目录」拼成
function roots() {
  const out = [];
  for (const lang of LANGS) {
    for (const track of TRACKS) {
      out.push({
        src: path.join(DOCS_DIR, track, lang),
        dest: path.join(DOCS_ROOT_DIR, lang, track),
      });
    }
    out.push({
      src: path.join(DOCS_DIR, 'common', lang),
      dest: path.join(DOCS_ROOT_DIR, lang),
    });
  }
  out.push({
    src: path.join(DOCS_DIR, 'public'),
    dest: path.join(DOCS_ROOT_DIR, 'public'),
  });
  return out;
}

function walkFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

function sameContent(a, b) {
  try {
    if (fs.statSync(a).size !== fs.statSync(b).size) return false;
    return fs.readFileSync(a).equals(fs.readFileSync(b));
  } catch {
    return false;
  }
}

// 把源树同步到 .docs-root：拷贝新增/变化的文件，删掉源里已不存在的文件。
export function assembleDocsRoot({ log = false } = {}) {
  const desired = new Map(); // 目标绝对路径 -> 源绝对路径
  for (const { src, dest } of roots()) {
    if (!fs.existsSync(src)) continue;
    for (const file of walkFiles(src)) {
      desired.set(path.join(dest, path.relative(src, file)), file);
    }
  }

  if (!desired.size) {
    throw new Error('docs/ 下没有找到页面，检查 docs/<track>/<lang>/ 是否存在');
  }

  let copied = 0;
  for (const [dest, src] of desired) {
    if (sameContent(src, dest)) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    copied += 1;
  }

  // 清理源里已删除或移动的页面，避免旧页面残留在站点里
  let removed = 0;
  const prune = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        prune(full);
        if (!fs.readdirSync(full).length) fs.rmdirSync(full);
      } else if (!desired.has(full)) {
        fs.rmSync(full);
        removed += 1;
      }
    }
  };
  prune(DOCS_ROOT_DIR);

  if (log) {
    console.log(
      `.docs-root 已同步：${desired.size} 个文件` +
        (copied ? `，更新 ${copied} 个` : '') +
        (removed ? `，删除 ${removed} 个` : ''),
    );
  }
  return { total: desired.size, copied, removed };
}

// 开发模式：初始同步后盯着 docs/，改动时增量同步到 .docs-root，
// 让 Rspress dev server 的监听能在页面上生效。
export function watchDocsRoot(onSync) {
  let timer = null;
  let running = false;
  let pending = false;

  const sync = () => {
    if (running) {
      pending = true;
      return;
    }
    running = true;
    try {
      const result = assembleDocsRoot();
      onSync?.(result);
    } catch (error) {
      console.error(`.docs-root 同步失败：${error.message}`);
    } finally {
      running = false;
      if (pending) {
        pending = false;
        schedule();
      }
    }
  };

  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(sync, 120);
  };

  const watcher = fs.watch(DOCS_DIR, { recursive: true }, schedule);
  return () => {
    if (timer) clearTimeout(timer);
    watcher.close();
  };
}

const invokedAsScript =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedAsScript) {
  assembleDocsRoot({ log: true });
}
