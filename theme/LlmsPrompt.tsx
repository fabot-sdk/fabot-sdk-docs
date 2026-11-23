import { useI18n, useLang, useSite } from '@rspress/core/runtime';
import { Prompt } from '@rspress/core/theme-original';
import { useMemo } from 'react';

// 站点发布地址（含 GitHub Pages 项目路径）。不要用 site.base：本地构建 base 是 '/'，
// 拼出来的地址在线上并不存在；也不要加版本前缀——当前 main 的页面永远对应线上默认版。
const SITE_ROOT = 'https://fabot-sdk.github.io/fabot-sdk-docs';

type LlmsFile = 'llms.txt' | 'llms-full.txt';

function useLlmsUrl(file: LlmsFile): string {
  const { site } = useSite();
  const lang = useLang();

  return useMemo(() => {
    // 与 DownloadMenu 同一套语言前缀规则：非默认语言加 /<lang>
    const langPrefix = lang && lang !== site.lang ? `/${lang}` : '';
    return `${SITE_ROOT}${langPrefix}/${file}`;
  }, [file, lang, site.lang]);
}

/**
 * 首页的「用 AI 读文档」卡片：展示一段可直接粘贴给 AI 助手的提示词并提供一键复制。
 *
 * 复制交互复用 Rspress 内置 Prompt 组件（复制按钮、已复制反馈、折叠都由它提供），
 * 这里只负责把 llms.txt / llms-full.txt 的线上绝对地址拼进提示词。
 */
export function LlmsPrompt({ file }: { file: LlmsFile }) {
  const t = useI18n();
  const url = useLlmsUrl(file);
  const isIndex = file === 'llms.txt';

  return (
    <Prompt
      prompt={t(isIndex ? 'llmsPromptIndexBody' : 'llmsPromptFullBody', { url })}
      eyebrow={t('llmsPromptEyebrow')}
      title={t(isIndex ? 'llmsPromptIndexTitle' : 'llmsPromptFullTitle')}
      description={t(isIndex ? 'llmsPromptIndexDesc' : 'llmsPromptFullDesc')}
      defaultCollapsed={false}
    />
  );
}
