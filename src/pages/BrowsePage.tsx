import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '../components/EmptyState.tsx';
import { PeriodSection } from '../components/PeriodSection.tsx';
import { KindBadge } from '../components/ui.tsx';
import { chronicleIndex as index, dataset } from '../data/index.ts';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { formatYearRange } from '../lib/format.ts';
import { periodsOfDynasties, regimesOfDynasty } from '../lib/lookup.ts';
import { filterEras } from '../lib/search.ts';

const ERA_COUNT_BY_DYNASTY = new Map<string, number>();
for (const regime of dataset.regimes) {
  ERA_COUNT_BY_DYNASTY.set(
    regime.dynastyId,
    (ERA_COUNT_BY_DYNASTY.get(regime.dynastyId) ?? 0) +
      dataset.eras.filter((e) => e.regimeId === regime.id).length,
  );
}

export function BrowsePage() {
  usePageMeta({
    title: '按朝代浏览',
    description: `按朝代浏览中国历代纪年：${dataset.dynasties.length} 个朝代 / 时期、${dataset.regimes.length} 个政权、${dataset.eras.length} 条纪年，可按年号、政权或朝代筛选。`,
  });
  const [filter, setFilter] = useState('');
  const periods = useMemo(() => periodsOfDynasties(dataset), []);
  const matched = useMemo(
    () => (filter.trim() ? filterEras(filter, index, dataset) : []),
    [filter],
  );
  const filtering = filter.trim() !== '';

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 tabIndex={-1} className="font-serif text-2xl text-ink outline-none sm:text-3xl">
          按朝代浏览
        </h1>
        <p className="text-sm text-ink-muted">
          共 {dataset.dynasties.length} 个朝代 / 时期、{dataset.regimes.length} 个政权、
          {dataset.eras.length} 条纪年。可按朝代 → 政权 → 年号逐级翻阅，或直接筛选年号名。
        </p>
      </header>

      <div className="flex items-center gap-2">
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="筛选年号名 / 政权 / 朝代，如 贞观、明"
          aria-label="筛选年号"
          className="h-10 w-full rounded-xl border border-line-strong bg-card px-3 text-sm text-ink outline-none placeholder:text-ink-muted focus:border-ring focus:ring-2 focus:ring-ring/30"
        />
        {filtering && (
          <button
            type="button"
            onClick={() => setFilter('')}
            className="shrink-0 rounded-lg border border-line px-3 py-2 text-sm text-ink-muted transition-colors hover:border-ring hover:text-ring-deep"
          >
            清除
          </button>
        )}
      </div>

      {filtering ? (
        matched.length > 0 ? (
          <section className="space-y-2">
            <h2 className="text-base font-medium tracking-wide text-ink-muted">
              筛选结果
              <span className="ml-1.5 text-xs text-ink-muted">{matched.length}</span>
            </h2>
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
              {matched.map((era) => {
                const regime = index.regimeById.get(era.regimeId);
                const ruler = era.rulerId ? index.rulerById.get(era.rulerId) : undefined;
                return (
                  <li key={era.id}>
                    <Link
                      to={`/era/${era.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper-deep/70"
                    >
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-baseline gap-x-1.5 font-serif text-base text-ink">
                          {era.name}
                          <KindBadge kind={era.kind} />
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-ink-muted">
                          {regime?.name}
                          {ruler ? ` · ${ruler.name}${ruler.personalName ? ` ${ruler.personalName}` : ''}` : ''}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-sm tabular-nums text-ink-muted">
                        {formatYearRange(era.firstYear, era.lastYear)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <EmptyState
            title={`没有找到与「${filter.trim()}」匹配的纪年`}
            description="试试完整的年号名（如「贞观」「崇祯」）、政权名（如「辽」「西夏」）或朝代名（如「明」）。"
          />
        )
      ) : (
        <div className="space-y-8">
          {periods.map(({ period, dynasties }) => (
            <PeriodSection key={period} period={period}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {dynasties.map((d) => {
                  const regimes = regimesOfDynasty(dataset, d.id);
                  const eraCount = ERA_COUNT_BY_DYNASTY.get(d.id) ?? 0;
                  return (
                    <li key={d.id}>
                      <Link
                        to={`/dynasty/${d.id}`}
                        className="flex h-full flex-col rounded-card border border-line bg-card px-4 py-3 transition-colors hover:border-ring"
                      >
                        <span className="flex items-baseline gap-2">
                          <span className="font-serif text-lg text-ink">{d.name}</span>
                          {d.fullName !== d.name && (
                            <span className="text-xs text-ink-muted">{d.fullName}</span>
                          )}
                          <span className="ml-auto text-xs tabular-nums text-ink-muted">
                            {formatYearRange(d.startYear, d.endYear)}
                          </span>
                        </span>
                        <span className="mt-1.5 text-xs text-ink-muted">
                          {regimes.length} 个政权 · {eraCount} 条纪年
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </PeriodSection>
          ))}
        </div>
      )}
    </div>
  );
}
