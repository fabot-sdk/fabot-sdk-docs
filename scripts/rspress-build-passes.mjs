import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 单次 `rspress build` 会同时做 HTML SSG 与 llms/Markdown SSG。
// 文档扩到三百多页后，冷构建峰值会超过常见 CI 容器的 4GiB，进程在
// Markdown 渲染完成后被 SIGKILL。流水线直接跑 `rspress build`，所以
// 拆趟逻辑必须挂在配置加载阶段，而不能只改 package.json 的 scripts。
//
// 第一趟只出 HTML（关掉 llms，SSG 走 worker 且限制线程数）；
// 第二趟只出每页 Markdown 与 llms.txt / llms-full.txt，写到临时目录再拷回。
// 两趟是独立进程，峰值内存不再叠加。

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MD_OUT_DIR = path.join(repoRoot, '.doc_build_md');
const RSPRESS_BIN = path.join(repoRoot, 'node_modules/@rspress/core/bin/rspress.js');

export function currentBuildPass() {
  return process.env.FABOT_DOCS_BUILD_PASS ?? '';
}

export function isRspressBuild() {
  return process.argv.includes('build');
}

export function splitBuildOverrides() {
  const pass = currentBuildPass();
  if (pass === 'html') {
    return {
      llms: false,
      ssg: { experimentalWorker: true },
    };
  }
  if (pass === 'md') {
    return {
      outDir: MD_OUT_DIR,
      // 关掉 HTML SSG，避免第二趟用 CSR 空壳覆盖第一趟的预渲染页面。
      ssg: false,
    };
  }
  return {};
}

function htmlOutDir() {
  return path.resolve(repoRoot, process.env.RSPRESS_OUT_DIR ?? 'doc_build');
}

function runPass(pass) {
  const env = {
    ...process.env,
    FABOT_DOCS_BUILD_PASS: pass,
  };
  if (pass === 'html' && !env.RSPRESS_SSG_WORKER_THREAD_COUNT) {
    // 4 个 worker 在 4GiB 容器里仍会顶满；2 个线程实测能完整跑完 HTML SSG。
    env.RSPRESS_SSG_WORKER_THREAD_COUNT = '2';
  }
  const result = spawnSync(process.execPath, [RSPRESS_BIN, ...process.argv.slice(2)], {
    cwd: repoRoot,
    env,
    stdio: 'inherit',
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function copyLlmsArtifacts(fromDir, toDir) {
  if (!existsSync(fromDir)) {
    throw new Error(`Markdown 构建产物不存在：${fromDir}`);
  }
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (
        entry.name.endsWith('.md') ||
        entry.name === 'llms.txt' ||
        entry.name === 'llms-full.txt'
      ) {
        const dest = path.join(toDir, path.relative(fromDir, full));
        mkdirSync(path.dirname(dest), { recursive: true });
        cpSync(full, dest);
      }
    }
  };
  walk(fromDir);
}

// 由 rspress.config.ts 在加载时调用。外层 `rspress build` 在这里完成两趟后退出；
// 子进程带着 FABOT_DOCS_BUILD_PASS，会继续走正常的单趟构建。
export function maybeRunSplitBuild() {
  if (!isRspressBuild() || currentBuildPass()) {
    return;
  }
  console.log('[docs] 分两趟构建：先 HTML，再 Markdown / llms');
  rmSync(MD_OUT_DIR, { recursive: true, force: true });
  runPass('html');
  runPass('md');
  copyLlmsArtifacts(MD_OUT_DIR, htmlOutDir());
  rmSync(MD_OUT_DIR, { recursive: true, force: true });
  process.exit(0);
}
