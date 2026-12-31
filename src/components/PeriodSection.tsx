import type { ReactNode } from 'react';

export function PeriodSection({ period, children }: { period: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 font-serif text-xl text-ink">
        <span aria-hidden="true" className="inline-block size-2 rounded-full bg-ring/70" />
        {period}
      </h2>
      {children}
    </section>
  );
}
