import { useLang } from '@rspress/core/runtime';
import type { ReactNode } from 'react';

export type ApiBadgeKind =
  | 'command'
  | 'operation'
  | 'channel'
  | 'event'
  | 'property'
  | 'alias'
  | 'required'
  | 'optional'
  | 'resource'
  | 'timeout'
  | 'overload'
  | 'neutral';

const DEFAULT_LABELS: Record<ApiBadgeKind, { zh: string; en: string }> = {
  command: { zh: 'Command', en: 'Command' },
  operation: { zh: 'Operation', en: 'Operation' },
  channel: { zh: 'Channel', en: 'Channel' },
  event: { zh: 'Event', en: 'Event' },
  property: { zh: 'Property', en: 'Property' },
  alias: { zh: '别名', en: 'Alias' },
  required: { zh: '必填', en: 'Required' },
  optional: { zh: '可选', en: 'Optional' },
  resource: { zh: '资源', en: 'Resource' },
  timeout: { zh: '超时', en: 'Timeout' },
  overload: { zh: '重载', en: 'Overload' },
  neutral: { zh: '', en: '' },
};

export interface ApiBadgeProps {
  kind?: ApiBadgeKind;
  children?: ReactNode;
}

export function ApiBadge({ kind = 'neutral', children }: ApiBadgeProps) {
  const lang = useLang();
  const isEn = lang === 'en';
  const text = children ?? (isEn ? DEFAULT_LABELS[kind].en : DEFAULT_LABELS[kind].zh);

  if (import.meta.env.SSG_MD) {
    return typeof text === 'string' ? `\`${text}\`` : text;
  }

  return <span className={`api-badge api-badge--${kind}`}>{text}</span>;
}
