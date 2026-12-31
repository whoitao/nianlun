import { useState } from 'react';
import type { EraEntry } from '../lib/lookup.ts';
import { ResultCard } from './ResultCard.tsx';
import { ToggleButton } from './ui.tsx';

interface RegimeGroupProps {
  title: string;
  entries: EraEntry[];
  year: number;
  highlightedEraId?: string;
  /** 民变/短命政权默认折叠 */
  collapsible?: boolean;
  defaultOpen?: boolean;
  testId?: string;
}

export function RegimeGroup({
  title,
  entries,
  year,
  highlightedEraId,
  collapsible = false,
  defaultOpen = true,
  testId,
}: RegimeGroupProps) {
  const [open, setOpen] = useState(defaultOpen);
  if (entries.length === 0) return null;

  const header = (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-medium tracking-wide text-ink-muted">
        {title}
        <span className="ml-1.5 text-xs text-ink-muted">{entries.length}</span>
      </h2>
    </div>
  );

  if (collapsible) {
    return (
      <section data-testid={testId} className="space-y-2">
        <ToggleButton expanded={open} onClick={() => setOpen((v) => !v)}>
          {title}
          <span className="text-xs text-ink-muted">（{entries.length}）</span>
        </ToggleButton>
        {open && (
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
            {entries.map((entry) => (
              <li key={entry.era.id}>
                <ResultCard
                  entry={entry}
                  year={year}
                  highlighted={entry.era.id === highlightedEraId}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <section data-testid={testId} className="space-y-2">
      {header}
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
        {entries.map((entry) => (
          <li key={entry.era.id}>
            <ResultCard
              entry={entry}
              year={year}
              highlighted={entry.era.id === highlightedEraId}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
