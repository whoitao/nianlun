import { Link } from 'react-router';
import { cn } from '../lib/cn.ts';
import { ganzhiOf } from '../lib/convert.ts';
import { formatAdYearLong, formatYearRange } from '../lib/format.ts';
import { groupByLegitimacy, type EraEntry } from '../lib/lookup.ts';
import type { Regime } from '../lib/types.ts';
import { RegimeGroup } from './RegimeGroup.tsx';
import { Card } from './ui.tsx';

const linkClass = 'text-ring underline-offset-4 hover:underline';

interface TimelineDetailProps {
  year: number;
  entries: EraEntry[];
  className?: string;
}

export function TimelineDetail({ year, entries, className }: TimelineDetailProps) {
  const { ganzhi, zodiac } = ganzhiOf(year);
  const primary = entries[0];
  const groups = groupByLegitimacy(entries);
  const coexisting = new Map<string, Regime>();
  for (const entry of entries) {
    if (entry.regime.legitimacy !== 'main') continue;
    if (primary && entry.regime.id === primary.regime.id) continue;
    coexisting.set(entry.regime.id, entry.regime);
  }

  return (
    <section data-testid="timeline-detail" className={cn('space-y-4', className)}>
      <Card className="px-4 py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="font-serif text-2xl text-ink">
            {formatAdYearLong(year)}
            <span className="ml-2 text-sm font-normal text-ink-muted">
              {ganzhi}年（{zodiac}）
            </span>
          </h2>
          <Link to={`/year/${year}`} className={`text-sm ${linkClass}`}>
            查看该年详情 →
          </Link>
        </div>

        {primary ? (
          <dl className="mt-3 grid gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-ink-muted">主朝代</dt>
            <dd data-testid="timeline-primary">
              {primary.dynasty ? (
                <>
                  <Link to={`/dynasty/${primary.dynasty.id}`} className={`font-serif ${linkClass}`}>
                    {primary.dynasty.name}
                  </Link>
                  <span className="ml-1.5 text-xs text-ink-muted">
                    {primary.dynasty.period} ·{' '}
                    {formatYearRange(primary.dynasty.startYear, primary.dynasty.endYear)}
                  </span>
                </>
              ) : (
                <span className="font-serif text-ink">{primary.regime.name}</span>
              )}
            </dd>

            <dt className="text-ink-muted">主政权</dt>
            <dd>
              <Link to={`/regime/${primary.regime.id}`} className={linkClass}>
                {primary.regime.name}
              </Link>
              <span className="ml-1.5 text-xs text-ink-muted">
                {formatYearRange(primary.regime.startYear, primary.regime.endYear)}
              </span>
            </dd>

            {coexisting.size > 0 && (
              <>
                <dt className="text-ink-muted">并存政权</dt>
                <dd data-testid="timeline-coexisting" className="flex flex-wrap gap-x-2 gap-y-1">
                  {[...coexisting.values()].map((regime) => (
                    <Link key={regime.id} to={`/regime/${regime.id}`} className={linkClass}>
                      {regime.name}
                    </Link>
                  ))}
                </dd>
              </>
            )}
          </dl>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">
            该年份暂无纪年数据，详见 <Link to="/about" className={linkClass}>关于</Link>。
          </p>
        )}
      </Card>

      {groups.map((group) => (
        <RegimeGroup
          key={group.legitimacy}
          testId={`group-${group.legitimacy}`}
          title={group.label}
          entries={group.entries}
          year={year}
          collapsible={group.legitimacy === 'rebel'}
          defaultOpen={group.legitimacy !== 'rebel'}
        />
      ))}
    </section>
  );
}
