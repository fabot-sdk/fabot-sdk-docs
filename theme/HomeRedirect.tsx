import { useEffect } from 'react';
import { useLocation, withBase } from '@rspress/core/runtime';

// 站点入口 /（以及 /en/）自动跳到 Python 文档首页。
//
// index.mdx 的 <meta http-equiv="refresh"> 只管首屏直接加载；站内 SPA 路由切回
// 根路径时不会重新解析 <head>，所以这里再补一次客户端跳转。两者都保留：
// meta 覆盖无 JS / 爬虫与 file:// 场景，这里覆盖站内导航。

function normalizeBase(base: string): string {
  const trimmed = base.replace(/\/$/, '');
  return trimmed === '/' ? '' : trimmed;
}

export function HomeRedirect() {
  const location = useLocation();

  useEffect(() => {
    const base = normalizeBase(withBase('/'));
    let p = window.location.pathname || '/';
    if (base && (p === base || p.startsWith(`${base}/`))) {
      p = p.slice(base.length);
    }
    if (!p.startsWith('/')) {
      p = `/${p}`;
    }

    const locale = /^\/en(?:\/|$)/.test(p) ? '/en' : '';
    const rest = locale ? p.slice(locale.length) || '/' : p;
    const home = rest.replace(/\/index\.html$/, '/').replace(/\/+$/, '/') || '/';
    if (home === '/') {
      window.location.replace(`${base}${locale}/python/`);
    }
  }, [location?.pathname]);

  return null;
}
