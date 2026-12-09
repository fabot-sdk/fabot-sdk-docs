import { spawn } from 'node:child_process';
import { assembleDocsRoot, watchDocsRoot } from './docs-root.mjs';

// `npm run dev`：先把 docs/ 拼装成 Rspress 认得的语言优先目录树，
// 再启动 dev server，并在改源文件时增量同步，保持热更新可用。

assembleDocsRoot({ log: true });

const rspress = process.platform === 'win32' ? 'rspress.cmd' : 'rspress';
const child = spawn(rspress, ['dev', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: process.env,
});

const stopWatching = watchDocsRoot(({ copied, removed }) => {
  const changes = [copied ? `更新 ${copied} 个` : '', removed ? `删除 ${removed} 个` : '']
    .filter(Boolean)
    .join('，');
  if (changes) console.log(`[docs] ${changes}文件，已同步到 .docs-root`);
});

const shutdown = (signal) => {
  stopWatching();
  child.kill(signal);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

child.on('exit', (code) => {
  stopWatching();
  process.exit(code ?? 0);
});
