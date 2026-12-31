import { Link } from 'react-router';
import { cn } from '../lib/cn.ts';
import { formatEraYear } from '../lib/format.ts';
import type { EraEntry } from '../lib/lookup.ts';
import { KindBadge } from './ui.tsx';

interface ResultCardProps {
  entry: EraEntry;
  year: number;
  highlighted?: boolean;
}

/** 单条纪年结果：政权 · 纪年 · 帝王，点击进入年号详情。 */
export function ResultCard({ entry, year, highlighted = false }: ResultCardProps) {
  const { era, n, regime, ruler } = entry;
  const rulerLine = ruler
    ? `${ruler.name}${ruler.personalName ? ` ${ruler.personalName}` : ''}`
    : regime.name;
  return (
    <Link
      to={`/era/${era.id}?year=${year}`}
      className={cn(
        'flex items-center gap-3 px-4 py-3 transition-colors',
        highlighted ? 'bg-ring-soft/70' : 'hover:bg-paper-deep/70',
      )}
    >
      <span
        className={cn(
          'w-14 shrink-0 truncate font-serif text-sm sm:w-20 sm:text-base',
          highlighted ? 'text-ring-deep' : 'text-ink-muted',
        )}
      >
        {regime.name}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-1.5 font-serif text-lg leading-tight text-ink">
          {formatEraYear(era.name, n)}
          {era.kind !== 'era' && <KindBadge kind={era.kind} className="self-center" />}
          {highlighted && (
            <span className="self-center rounded-full bg-ring px-2 py-0.5 text-xs leading-none text-paper">
              正在查看
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-xs text-ink-muted">{rulerLine}</span>
      </span>
      <span aria-hidden="true" className="shrink-0 text-xs text-ink-muted">
        →
      </span>
    </Link>
  );
}
