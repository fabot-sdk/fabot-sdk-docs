import {
  normalizeHrefInRuntime,
  useI18n,
  usePageData,
  withBase,
} from '@rspress/core/runtime';
import './doc-track-switch.css';

// Python / C++ 两套文档是逐路径同名的两棵树：源文件在 docs/python/<locale>/… 与
// docs/cpp/<locale>/…，构建后是 /python/… 与 /cpp/…。切换器固定在顶栏右侧，
// 只替换路由里的这一段，其余原样保留，因此同一页面在两轨之间总是一对一落点。
//
// 切换项用链接而不是下拉框：地址在 SSG 阶段就能按当前页算出来，
// 静态 HTML 里也是正确的（英文 C++ 页不会再显示成 Python），离线包里同样可点。

type Track = 'python' | 'cpp';

const TRACKS: Track[] = ['python', 'cpp'];
const LABEL: Record<Track, string> = { python: 'Python', cpp: 'C++' };
const NON_DEFAULT_LOCALES = ['en'];

// 剥掉非默认语言前缀（页面数据里的 routePath 形如 /en/cpp/…）。
function splitLocale(routePath: string): { locale: string; rest: string } {
  const p = routePath.startsWith('/') ? routePath : `/${routePath}`;
  const first = p.split('/')[1] || '';
  if (NON_DEFAULT_LOCALES.includes(first)) {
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

// 当前页在目标轨里的对应地址；不在任一轨（首页、安装总览、机器人系统）时落到该轨首页。
function trackHref(routePath: string, track: Track): string {
  const { locale, rest } = splitLocale(routePath);
  const inner = matchTrack(rest)?.inner ?? '/';
  const target = `${locale}/${track}${inner}`;
  // 站点产物是 page.html 形态，和站内链接用同一套归一化；withBase 负责版本与部署前缀。
  return withBase(normalizeHrefInRuntime(target));
}

export function DocTrackSwitch() {
  const t = useI18n();
  const { page } = usePageData();
  const routePath = page.routePath || '/';
  const { rest } = splitLocale(routePath);
  const active = matchTrack(rest)?.track;
  // 不在任一轨时默认高亮 Python（与入口页的落点一致），但只有真正在轨内才算「当前」。
  const selected: Track = active ?? 'python';

  return (
    <div
      className="doc-track-switch"
      role="group"
      aria-label={t('trackSwitch')}
      title={t('trackSwitch')}
    >
      {TRACKS.map((track) => (
        <a
          key={track}
          className={`doc-track-switch__item${
            track === selected ? ' doc-track-switch__item--active' : ''
          }`}
          href={trackHref(routePath, track)}
          aria-current={active === track ? 'page' : undefined}
          onClick={(event) => {
            // 点击当前轨（含同页刷新）不重新加载
            if (track === active) {
              event.preventDefault();
            }
          }}
        >
          {LABEL[track]}
        </a>
      ))}
    </div>
  );
}
