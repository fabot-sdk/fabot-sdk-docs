// 离线包的命名与发布位置，构建期共用：
//   - rspress.config.ts 用 zip 名注入顶栏下载项（theme/DownloadMenu.tsx）；
//   - scripts/build-offline-bundle.mjs 用同一名字打包并复制进构建产物。
// 两处必须一致，否则下载项指向不存在的文件。

// 站点根下的发布目录：线上即 https://fabot-sdk.github.io/fabot-sdk-docs/downloads/
export const OFFLINE_DOWNLOAD_DIR = 'downloads';

export function offlineZipName(version) {
  return `fabot-sdk-docs-${version}-offline.zip`;
}
