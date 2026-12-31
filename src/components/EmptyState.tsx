import type { ReactNode } from 'react';

export function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-line bg-card/60 px-5 py-8 text-center">
      <p className="font-serif text-lg text-ink">{title}</p>
      {description && <div className="mt-2 text-sm text-ink-muted">{description}</div>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
