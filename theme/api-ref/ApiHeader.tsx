import { useLang } from '@rspress/core/runtime';
import { ApiBadge, type ApiBadgeKind } from './ApiBadge';

export interface ApiHeaderTrait {
  label: string;
  kind?: ApiBadgeKind;
}

export interface ApiHeaderProps {
  id: string;
  slots: string[];
  domain: string;
  version: string;
  resource?: string;
  importPath?: string;
  summary?: string;
  traits?: ApiHeaderTrait[];
}

export function ApiHeader({
  id,
  slots,
  domain,
  version,
  resource,
  importPath,
  summary,
  traits,
}: ApiHeaderProps) {
  const lang = useLang();
  const isEn = lang === 'en';

  const labels = isEn
    ? {
        id: 'Capability ID',
        slots: slots.length > 1 ? 'Slots' : 'Slot',
        domain: 'Domain',
        version: 'Version',
        resource: 'Resource Lock',
        importPath: 'Import / Header',
        none: 'None',
      }
    : {
        id: '能力 ID',
        slots: '槽位入口',
        domain: '能力域',
        version: '能力版本',
        resource: '资源锁',
        importPath: '导入 / 头文件',
        none: '无',
      };

  if (import.meta.env.SSG_MD) {
    const lines: string[] = [];
    if (summary) {
      lines.push(summary, '');
    }
    lines.push(`- **${labels.id}**: \`${id}\``);
    lines.push(`- **${labels.slots}**: ${slots.map((s) => `\`${s}\``).join(' / ')}`);
    lines.push(`- **${labels.domain}**: \`${domain}\` · **${labels.version}**: \`${version}\``);
    if (resource) {
      lines.push(`- **${labels.resource}**: \`${resource}\``);
    }
    if (importPath) {
      lines.push(`- **${labels.importPath}**: \`${importPath}\``);
    }
    return `${lines.join('\n')}\n\n`;
  }

  return (
    <div className="api-header">
      {(summary || (traits && traits.length > 0)) && (
        <div className="api-header__top">
          {summary && <p className="api-header__summary">{summary}</p>}
          {traits && traits.length > 0 && (
            <div className="api-header__traits">
              {traits.map((trait, index) => (
                <ApiBadge key={`${trait.label}-${index}`} kind={trait.kind ?? 'neutral'}>
                  {trait.label}
                </ApiBadge>
              ))}
            </div>
          )}
        </div>
      )}
      <dl className="api-header__grid">
        <div className="api-header__item">
          <dt>{labels.id}</dt>
          <dd>
            <code>{id}</code>
          </dd>
        </div>
        <div className="api-header__item">
          <dt>{labels.slots}</dt>
          <dd className="api-header__slots">
            {slots.map((slot) => (
              <code key={slot}>{slot}</code>
            ))}
          </dd>
        </div>
        <div className="api-header__item">
          <dt>{labels.domain}</dt>
          <dd>
            <code>{domain}</code>
          </dd>
        </div>
        <div className="api-header__item">
          <dt>{labels.version}</dt>
          <dd>
            <code>{version}</code>
          </dd>
        </div>
        <div className="api-header__item">
          <dt>{labels.resource}</dt>
          <dd>{resource ? <code>{resource}</code> : <span className="api-header__muted">{labels.none}</span>}</dd>
        </div>
        {importPath && (
          <div className="api-header__item api-header__item--wide">
            <dt>{labels.importPath}</dt>
            <dd>
              <code>{importPath}</code>
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
