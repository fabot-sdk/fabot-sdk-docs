// 构建期注入的常量，见 rspress.config.ts 的 builderConfig.source.define。
declare const __OFFLINE_ZIP_NAME__: string;

interface ImportMetaEnv {
  readonly SSG_MD?: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
