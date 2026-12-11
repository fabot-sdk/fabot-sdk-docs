import { useLang } from '@rspress/core/runtime';
import { ApiBadge, type ApiBadgeKind } from './ApiBadge';

export interface ApiMetaBarProps {
  kind: Extract<ApiBadgeKind, 'command' | 'operation' | 'channel' | 'event' | 'property'>;
  timeout?: string;
  resource?: string;
  alias?: string;
  overloads?: string;
  cancellable?: boolean;
}

export function ApiMetaBar({
  kind,
  timeout,
  resource,
  alias,
  overloads,
  cancellable,
}: ApiMetaBarProps) {
  const lang = useLang();
  const isEn = lang === 'en';

  const labels = isEn
    ? {
        timeout: 'Default timeout',
        resource: 'Resource',
        alias: 'Alias',
        cancellable: 'Cancellable',
      }
    : {
        timeout: '默认超时',
        resource: '占用资源',
        alias: '别名',
        cancellable: '可取消',
      };

  const kindLabel =
    kind === 'command'
      ? 'Command'
      : kind === 'operation'
        ? 'Operation'
        : kind === 'channel'
          ? 'Channel'
          : kind === 'event'
            ? 'Event'
            : 'Property';

  if (import.meta.env.SSG_MD) {
    const parts: string[] = [`\`${kindLabel}\``];
    if (timeout) parts.push(`${labels.timeout}: \`${timeout}\``);
    if (resource) parts.push(`${labels.resource}: \`${resource}\``);
    if (cancellable) parts.push(labels.cancellable);
    if (alias) parts.push(`${labels.alias}: \`${alias}\``);
    if (overloads) parts.push(overloads);
    return `> ${parts.join(' · ')}\n\n`;
  }

  return (
    <div className="api-meta-bar">
      <ApiBadge kind={kind}>{kindLabel}</ApiBadge>
      {timeout && (
        <span className="api-meta-bar__chip">
          <span className="api-meta-bar__label">{labels.timeout}</span>
          <code>{timeout}</code>
        </span>
      )}
      {resource && (
        <span className="api-meta-bar__chip api-meta-bar__chip--resource">
          <span className="api-meta-bar__label">{labels.resource}</span>
          <code>{resource}</code>
        </span>
      )}
      {cancellable && <ApiBadge kind="neutral">{labels.cancellable}</ApiBadge>}
      {alias && (
        <span className="api-meta-bar__chip">
          <span className="api-meta-bar__label">{labels.alias}</span>
          <code>{alias}</code>
        </span>
      )}
      {overloads && <ApiBadge kind="overload">{overloads}</ApiBadge>}
    </div>
  );
}
