import {
  isProduction,
  routePathToMdPath,
  useI18n,
  usePageData,
  useSite,
  withBase,
} from '@rspress/core/runtime';
import { useEffect, useMemo, useRef } from 'react';
import './download-menu.css';

// 软件交付平台上的产品页；换产品只改这一处
const RELEASE_PORTAL_URL =
  'https://app.five-ages.ai/downloads#p=0eec0050-0430-4e36-acb4-627be7bdd6ed';

// 离线包发布在站点根的 downloads/ 下，文件名按 package.json 的 version 由
// rspress.config.ts 在构建期注入（见 scripts/offline/downloads.mjs）。
const OFFLINE_ZIP_HREF = withBase(`/downloads/${__OFFLINE_ZIP_NAME__}`);

function llmsPath(lang: string, defaultLang: string, file: string): string {
  const prefix = lang && lang !== defaultLang ? `/${lang}` : '';
  return withBase(`${prefix}/${file}`);
}

function pageDownloadName(
  routePath: string,
  lang: string,
  defaultLang: string,
): string {
  const segments = routePath.split('/').filter(Boolean);
  const last = segments[segments.length - 1];
  const langPrefix = lang && lang !== defaultLang ? `${lang}-` : '';
  return last ? `${langPrefix}${last}.md` : `fabot-sdk-docs-${langPrefix}index.md`;
}

export function DownloadMenu() {
  const t = useI18n();
  const { site } = useSite();
  const { page } = usePageData();
  const detailsRef = useRef<HTMLDetailsElement>(null);

  // <details> 默认只在再次点击 summary 时收起；补上「点外部或按 Esc 关闭」，
  // 免得下拉菜单一直挂在顶栏下面。
  useEffect(() => {
    const closeOnOutside = (event: PointerEvent) => {
      const details = detailsRef.current;
      if (
        details?.open &&
        event.target instanceof Node &&
        !details.contains(event.target)
      ) {
        details.open = false;
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && detailsRef.current) {
        detailsRef.current.open = false;
      }
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const links = useMemo(() => {
    const lang = page.lang ?? site.lang;
    const isDefaultLang = !lang || lang === site.lang;
    const fullTxt = llmsPath(lang, site.lang, 'llms-full.txt');
    const indexTxt = llmsPath(lang, site.lang, 'llms.txt');
    const mdPath = routePathToMdPath(page.routePath);

    return [
      {
        key: 'page',
        label: t('downloadPage'),
        href: mdPath,
        download: pageDownloadName(page.routePath, lang, site.lang),
      },
      {
        key: 'full',
        label: t('downloadFull'),
        href: fullTxt,
        download: isDefaultLang
          ? 'fabot-sdk-docs-full.md'
          : `fabot-sdk-docs-full-${lang}.md`,
      },
      {
        key: 'index',
        label: t('downloadIndex'),
        href: indexTxt,
        download: isDefaultLang
          ? 'fabot-sdk-docs-llms.txt'
          : `fabot-sdk-docs-llms-${lang}.txt`,
      },
    ];
  }, [page.lang, page.routePath, site.lang, t]);

  // 下载文件只在构建阶段生成；开发服务器会把这些路径回退成 HTML 页面，导致下载失败
  if (!isProduction()) {
    return (
      <details className="doc-download" ref={detailsRef}>
        <summary className="doc-download__trigger">{t('download')}</summary>
        <ul className="doc-download__menu">
          <li>
            <a
              className="doc-download__item"
              href={RELEASE_PORTAL_URL}
              target="_blank"
              rel="noreferrer"
            >
              {t('downloadRelease')}
            </a>
          </li>
          <li className="doc-download__note">{t('downloadDevHint')}</li>
        </ul>
      </details>
    );
  }

  return (
    <details className="doc-download" ref={detailsRef}>
      <summary className="doc-download__trigger">{t('download')}</summary>
      <ul className="doc-download__menu">
        <li>
          <a
            className="doc-download__item"
            href={RELEASE_PORTAL_URL}
            target="_blank"
            rel="noreferrer"
          >
            {t('downloadRelease')}
          </a>
        </li>
        <li>
          <a
            className="doc-download__item doc-download__item--offline"
            href={OFFLINE_ZIP_HREF}
          >
            {t('downloadOffline')}
          </a>
        </li>
        {links.map((link) => (
          <li key={link.key}>
            <a
              className="doc-download__item"
              href={link.href}
              download={link.download}
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
