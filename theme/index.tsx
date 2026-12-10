import { Layout as BasicLayout } from '@rspress/core/theme-original';
import './doc-track-switch.css';
import { DocTrackSwitch } from './DocTrackSwitch';
import { DownloadMenu } from './DownloadMenu';
import { HomeRedirect } from './HomeRedirect';
import { VersionSelect } from './VersionSelect';

const Layout = () => (
  <>
    {/* 站点入口 /（与 /en/）自动落到 Python 文档首页；组件不渲染 DOM。 */}
    <HomeRedirect />
    <BasicLayout
      // 顶栏右侧从左到右：版本 → 下载 → 搜索/导航 → Python/C++ 切换 → 语言。
      // afterNavMenu 排在 NavLangs（语言）之前，因此 Python/C++ 切换器
      // 与语言切换相邻，左侧栏仍是普通的三章导航。
      afterNavMenu={<DocTrackSwitch />}
      beforeNavMenu={
        <>
          <VersionSelect />
          <DownloadMenu />
        </>
      }
    />
  </>
);

export { Layout };
export { LlmsPrompt } from './LlmsPrompt';
export * from '@rspress/core/theme-original';
