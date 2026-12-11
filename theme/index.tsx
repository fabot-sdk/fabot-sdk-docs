import { Layout as BasicLayout } from '@rspress/core/theme-original';
import './api-ref/api-reference.css';
import './doc-track-switch.css';
import './nav-toolbar.css';
import { DocTrackSwitch } from './DocTrackSwitch';
import { DownloadMenu } from './DownloadMenu';
import { HomeRedirect } from './HomeRedirect';
import { VersionSelect } from './VersionSelect';

const Layout = () => (
  <>
    {/* 站点入口 /（与 /en/）自动落到 Python 文档首页；组件不渲染 DOM。 */}
    <HomeRedirect />
    <BasicLayout
      // 顶栏右侧依次是：文档轨切换 → 版本 → 下载（同一组自定义控件），
      // 再接内置的搜索、语言与主题。分组样式见 nav-toolbar.css。
      beforeNavMenu={
        <div className="doc-nav-tools">
          <DocTrackSwitch />
          <VersionSelect />
          <DownloadMenu />
        </div>
      }
    />
  </>
);

export { Layout };
export { ApiBadge, ApiDetails, ApiHeader, ApiMetaBar } from './api-ref';
export { LlmsPrompt } from './LlmsPrompt';
export * from '@rspress/core/theme-original';
