import type { ReactNode } from 'react';

export interface ApiDetailsProps {
  summary: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function ApiDetails({ summary, defaultOpen = false, children }: ApiDetailsProps) {
  if (import.meta.env.SSG_MD) {
    return (
      <>
        {`\n**${summary}**\n\n`}
        {children}
        {'\n'}
      </>
    );
  }

  return (
    <details className="api-details" open={defaultOpen}>
      <summary className="api-details__summary">{summary}</summary>
      <div className="api-details__body">{children}</div>
    </details>
  );
}
