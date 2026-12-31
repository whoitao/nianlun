import { Link } from 'react-router';
import { cn } from '../lib/cn.ts';
import { eraBase, ganzhiOf } from '../lib/convert.ts';
import { formatAdYear, formatEraYear } from '../lib/format.ts';
import type { Era } from '../lib/types.ts';

interface EraYearListProps {
  era: Era;
  currentYear?: number;
}

/** 年号逐年列表：年次 ↔ 公元年 ↔ 干支，当前查看年份高亮。 */
export function EraYearList({ era, currentYear }: EraYearListProps) {
  const base = eraBase(era);
  const rows: { year: number; n: number }[] = [];
  for (let year = era.firstYear; year <= era.lastYear; year++) {
    rows.push({ year, n: year - base + 1 });
  }
  return (
    <ol data-testid="era-year-list" className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
      {rows.map(({ year, n }) => {
        const current = year === currentYear;
        return (
          <li key={year}>
            <Link
              to={`/year/${year}?era=${era.id}`}
              data-testid="era-year-row"
              aria-current={current ? 'true' : undefined}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 transition-colors',
                current ? 'bg-ring-soft/70' : 'hover:bg-paper-deep/70',
              )}
            >
              <span className="min-w-0 flex-1 truncate font-serif text-base text-ink">
                {formatEraYear(era.name, n)}
                {current && (
                  <span className="ml-2 rounded-full bg-ring px-2 py-0.5 align-middle text-xs leading-none text-paper">
                    当前
                  </span>
                )}
              </span>
              <span className="shrink-0 text-sm tabular-nums text-ink-muted">
                {formatAdYear(year)}
              </span>
              <span className="w-12 shrink-0 text-right text-xs text-ink-muted">
                {ganzhiOf(year).ganzhi}年
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
