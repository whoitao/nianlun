import { Link } from 'react-router';
import { chronicleIndex, dataset } from '../data/index.ts';
import { formatAdYear, formatEraYear } from '../lib/format.ts';
import { primaryAtYear, stepYear } from '../lib/lookup.ts';

function neighborText(year: number): string {
  const p = primaryAtYear(dataset, year);
  const base = formatAdYear(year);
  return p ? `${base}（${formatEraYear(p.era.name, p.n)}）` : base;
}

/** 上一年 / 下一年快捷切换（限定在数据覆盖范围内）。 */
export function YearNav({ year }: { year: number }) {
  const prev = stepYear(chronicleIndex, year, -1);
  const next = stepYear(chronicleIndex, year, 1);
  return (
    <nav aria-label="年份切换" className="flex items-stretch justify-between gap-3">
      {prev !== null ? (
        <Link
          to={`/year/${prev}`}
          className="group flex min-w-0 flex-1 flex-col rounded-card border border-line bg-card px-3 py-2 transition-colors hover:border-ring"
        >
          <span className="text-xs text-ink-muted">上一年</span>
          <span className="truncate font-serif text-sm text-ink group-hover:text-ring-deep">
            ← {neighborText(prev)}
          </span>
        </Link>
      ) : (
        <span className="flex-1" />
      )}
      {next !== null ? (
        <Link
          to={`/year/${next}`}
          className="group flex min-w-0 flex-1 flex-col items-end rounded-card border border-line bg-card px-3 py-2 text-right transition-colors hover:border-ring"
        >
          <span className="text-xs text-ink-muted">下一年</span>
          <span className="truncate font-serif text-sm text-ink group-hover:text-ring-deep">
            {neighborText(next)} →
          </span>
        </Link>
      ) : (
        <span className="flex-1" />
      )}
    </nav>
  );
}
