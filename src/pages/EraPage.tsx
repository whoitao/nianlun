import { Link, useParams, useSearchParams } from 'react-router';
import { EraYearList } from '../components/EraYearList.tsx';
import { ShareButton } from '../components/ShareButton.tsx';
import { BackLink, Card, KindBadge } from '../components/ui.tsx';
import { chronicleIndex as index, dataset } from '../data/index.ts';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { eraYearRange } from '../lib/convert.ts';
import { formatAdYear, formatYearRange } from '../lib/format.ts';
import { adjacentEras, dynastyOfRegime } from '../lib/lookup.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

export function EraPage() {
  const { eraId } = useParams();
  const [searchParams] = useSearchParams();
  const era = eraId ? index.eraById.get(eraId) : undefined;
  const regime = era ? index.regimeById.get(era.regimeId) : undefined;
  const rulerRef = era?.rulerId ? index.rulerById.get(era.rulerId) : undefined;
  usePageMeta(
    era
      ? {
          title: era.name,
          description: `${era.name}（${formatYearRange(era.firstYear, era.lastYear)}，共 ${era.lastYear - era.firstYear + 1} 年）：${regime ? `${regime.name}${rulerRef ? ` ${rulerRef.name}` : ''}纪年` : '纪年'}，含逐年列表与对应公元年份。`,
        }
      : { title: '没有找到这个年号' },
  );

  if (!era) {
    return <NotFoundPage title="没有找到这个年号" description={`纪年「${eraId ?? ''}」不在数据中。`} />;
  }

  const dynasty = regime ? dynastyOfRegime(dataset, regime) : undefined;
  const { prev, next } = adjacentEras(dataset, era);
  const total = era.lastYear - era.firstYear + 1;
  const { min, max } = eraYearRange(era);
  const yearParam = Number(searchParams.get('year'));
  const currentYear =
    Number.isInteger(yearParam) && yearParam !== 0 && Math.abs(yearParam) <= 9999
      ? yearParam
      : undefined;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {regime && (
          <BackLink to={`/regime/${regime.id}`}>
            {dynasty ? `${dynasty.name} · ` : ''}
            {regime.name}
          </BackLink>
        )}
        <header className="space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 tabIndex={-1} className="font-serif text-3xl text-ink outline-none">
              {era.name}
            </h1>
            <KindBadge kind={era.kind} />
            {dynasty && regime && (
              <Link
                to={`/regime/${regime.id}`}
                className="text-sm text-ink-muted transition-colors hover:text-ring"
              >
                {dynasty.name} · {regime.name}
              </Link>
            )}
            <ShareButton className="ml-auto self-center" />
          </div>
          <p className="text-sm text-ink-muted">
            {rulerRef
              ? `${rulerRef.name}${rulerRef.personalName ? `（${rulerRef.personalName}）` : ''}`
              : '—'}
            <span className="mx-1.5 text-line">|</span>
            {formatYearRange(era.firstYear, era.lastYear)} · 共 {total} 年
          </p>
        </header>
      </div>

      <Card className="px-4 py-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-ink-muted">元年</dt>
            <dd className="mt-0.5 font-serif text-base text-ink">{formatAdYear(era.firstYear)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">末年</dt>
            <dd className="mt-0.5 font-serif text-base text-ink">{formatAdYear(era.lastYear)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">总年数</dt>
            <dd className="mt-0.5 font-serif text-base text-ink">{total} 年</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">年次范围</dt>
            <dd className="mt-0.5 font-serif text-base text-ink">
              {min}—{max}
            </dd>
          </div>
          {era.kind === 'ruler' && era.countBaseYear !== undefined && (
            <div className="col-span-2 sm:col-span-4">
              <dt className="text-xs text-ink-muted">计数基准</dt>
              <dd className="mt-0.5 text-sm text-ink">
                沿用 {formatAdYear(era.countBaseYear)} 起算（{formatAdYear(era.countBaseYear)} = 第 1 年）
              </dd>
            </div>
          )}
          <div className="col-span-2">
            <dt className="text-xs text-ink-muted">别名 / 异体</dt>
            <dd className="mt-0.5 break-words text-sm text-ink-muted">
              {era.aliases && era.aliases.length > 0 ? era.aliases.join('、') : '—'}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs text-ink-muted">来源</dt>
            <dd className="mt-0.5 text-sm text-ink-muted">{era.source}</dd>
          </div>
        </dl>
        {era.note && (
          <p className="mt-4 border-t border-line pt-3 text-sm leading-relaxed text-ink-muted">
            {era.note}
          </p>
        )}
      </Card>

      <section className="space-y-2">
        <h2 className="flex items-baseline justify-between text-base font-medium tracking-wide text-ink-muted">
          <span>逐年列表</span>
          <span className="text-xs font-normal text-ink-muted">点击年份查看同期纪年</span>
        </h2>
        <EraYearList era={era} currentYear={currentYear} />
      </section>

      <nav aria-label="相邻纪年" className="flex items-stretch justify-between gap-3">
        {prev ? (
          <Link
            to={`/era/${prev.id}`}
            className="group flex min-w-0 flex-1 flex-col rounded-card border border-line bg-card px-3 py-2 transition-colors hover:border-ring"
          >
            <span className="text-xs text-ink-muted">上一纪年</span>
            <span className="truncate font-serif text-sm text-ink group-hover:text-ring-deep">
              ← {prev.name}
            </span>
          </Link>
        ) : (
          <span className="flex-1" />
        )}
        {next ? (
          <Link
            to={`/era/${next.id}`}
            className="group flex min-w-0 flex-1 flex-col items-end rounded-card border border-line bg-card px-3 py-2 text-right transition-colors hover:border-ring"
          >
            <span className="text-xs text-ink-muted">下一纪年</span>
            <span className="truncate font-serif text-sm text-ink group-hover:text-ring-deep">
              {next.name} →
            </span>
          </Link>
        ) : (
          <span className="flex-1" />
        )}
      </nav>
    </div>
  );
}
