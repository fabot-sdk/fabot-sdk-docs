import { useI18n, useLocation, withBase } from '@rspress/core/runtime';
import { useEffect, useState } from 'react';
import './doc-track-switch.css';

// Python / C++ 两套文档是逐路径同名的两棵树：源文件在 docs/python/<locale>/… 与
// docs/cpp/<locale>/…，构建后是 /python/… 与 /cpp/…。切换器固定在顶栏右侧，
// 只替换路由里的这一段，其余原样保留，因此同一页面在两轨之间总是一对一落点。

type Track = 'python' | 'cpp';

const TRACKS: Track[] = ['python', 'cpp'];
const LABEL: Record<Track, string> = { python: 'Python', cpp: 'C++' };

function normalizeBase(base: string): string {
  const trimmed = base.replace(/\/$/, '');
  return trimmed === '/' ? '' : trimmed;
}

// 剥掉站点 base，得到以 / 开头的站内路径。
function sitePath(pathname: string, base: string): string {
  let p = pathname || '/';
  if (base && (p === base || p.startsWith(`${base}/`))) {
    p = p.slice(base.length);
  }
  return p.startsWith('/') ? p : `/${p}`;
}

// 剥掉非默认语言前缀（传不带斜杠的语言名）。
function splitLocale(p: string, langs: string[]): { locale: string; rest: string } {
  const first = p.split('/')[1] || '';
  if (langs.includes(first)) {
    const remainder = p.slice(first.length + 1);
    return {
      locale: `/${first}`,
      rest: remainder.startsWith('/') ? remainder : `/${remainder}`,
    };
  }
  return { locale: '', rest: p };
}

function matchTrack(rest: string): { track: Track; inner: string } | undefined {
  const first = rest.split('/')[1] || '';
  if ((TRACKS as string[]).includes(first)) {
    const tail = rest.slice(first.length + 1).replace(/^\//, '');
    return { track: first as Track, inner: `/${tail}` };
  }
  return undefined;
}

export function DocTrackSwitch() {
  const t = useI18n();
  const location = useLocation();
  const localeLangs = ['en'];

  // 客户端读地址栏最可靠：SSG 阶段没有 window，英文站 useLocation 取值不稳定。
  const [current, setCurrent] = useState<Track | null>(null);
  useEffect(() => {
    const base = normalizeBase(withBase('/'));
    const sp = sitePath(window.location.pathname, base);
    const { rest } = splitLocale(sp, localeLangs);
    const m = matchTrack(rest) ?? matchTrack(sp);
    setCurrent(m ? m.track : null);
  }, [location?.pathname]);

  // 不在任一轨（首页、安装总览、机器人系统）时默认选中 Python，
  // 但切换器始终渲染，便于从任意页进入某一轨。
  const selected: Track = current ?? 'python';

  const onChange = (next: Track) => {
    if (next === selected) {
      return;
    }
    const base = normalizeBase(withBase('/'));
    const sp = sitePath(window.location.pathname, base);
    const { locale, rest } = splitLocale(sp, localeLangs);
    const m = matchTrack(rest) ?? matchTrack(sp);
    const inner = m ? m.inner : '/';
    window.location.assign(`${base}${locale}/${next}${inner}`);
  };

  return (
    <label className="doc-track-switch">
      <span className="doc-track-switch__label">{t('trackSwitch')}</span>
      <select
        className="doc-track-switch__control"
        value={selected}
        onChange={(event) => onChange(event.target.value as Track)}
      >
        {TRACKS.map((track) => (
          <option key={track} value={track}>
            {LABEL[track]}
          </option>
        ))}
      </select>
    </label>
  );
}
