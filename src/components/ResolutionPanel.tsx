import { Link } from 'react-router';
import { chronicleIndex as index, dataset } from '../data/index.ts';
import { ganzhiOf } from '../lib/convert.ts';
import { formatAdYear, formatAdYearLong, formatEraYear, formatYearRange } from '../lib/format.ts';
import { isYearCovered, primaryAtYear } from '../lib/lookup.ts';
import type { Resolution } from '../lib/parse.ts';
import { outOfRangeMessage, suggestionsFor } from '../lib/search.ts';
import { EmptyState } from './EmptyState.tsx';
import { Card, KindBadge } from './ui.tsx';

const actionLink =
  'inline-flex items-center gap-1 rounded-lg bg-ring px-3 py-1.5 text-sm text-paper transition-colors hover:bg-ring-deep';
const ghostLink =
  'inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-sm text-ink transition-colors hover:border-ring hover:text-ring-deep';

function rulerLine(rulerId?: string): string {
  if (!rulerId) return '';
  const r = index.rulerById.get(rulerId);
  if (!r) return '';
  return r.personalName ? `${r.name} ${r.personalName}` : r.name;
}

/** 首页原地展示的解析结果（带 ?q= 时也复用）。 */
export function ResolutionPanel({
  resolution,
  query,
}: {
  resolution: Resolution;
  query: string;
}) {
  switch (resolution.type) {
    case 'ad-year': {
      const { year } = resolution;
      const { ganzhi, zodiac } = ganzhiOf(year);
      const covered = isYearCovered(index, year);
      return (
        <Card className="px-5 py-5">
          <p className="text-xs tracking-wide text-ink-muted">公元年份</p>
          <p className="mt-1 font-serif text-2xl text-ink">{formatAdYearLong(year)}</p>
          <p className="mt-1 text-sm text-ink-muted">
            {ganzhi}年（{zodiac}）{covered ? '' : ' · 无年号纪年'}
          </p>
          <div className="mt-4">
            <Link to={`/year/${year}`} className={actionLink}>
              查看当年全部纪年 →
            </Link>
          </div>
        </Card>
      );
    }

    case 'era-year': {
      const era = index.eraById.get(resolution.eraId);
      if (!era) return null;
      const regime = index.regimeById.get(era.regimeId);
      const { year, n } = resolution;
      const { ganzhi, zodiac } = ganzhiOf(year);
      const total = era.lastYear - era.firstYear + 1;
      return (
        <div className="space-y-3">
          <p className="font-serif text-xl text-ink sm:text-2xl">
            {formatEraYear(era.name, n)}
            <span className="mx-2 text-ink-muted" aria-hidden="true">
              →
            </span>
            <span className="text-ring-deep">{formatAdYearLong(year)}</span>
            <span className="ml-2 text-sm text-ink-muted sm:text-base">
              {ganzhi}年（{zodiac}）
            </span>
          </p>
          <Card className="px-5 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="flex items-baseline gap-2 font-serif text-xl text-ink">
                {regime?.name} · {formatEraYear(era.name, n)}
                <KindBadge kind={era.kind} />
              </span>
              <span className="text-sm text-ink-muted">{rulerLine(era.rulerId)}</span>
            </div>
            <p className="mt-2 text-sm text-ink-muted">
              {era.name}元年 = {formatAdYear(era.firstYear)}，共 {total} 年（
              {formatYearRange(era.firstYear, era.lastYear)}）
            </p>
            {era.note && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{era.note}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/year/${year}?era=${era.id}`} className={actionLink}>
                查看 {formatAdYear(year)} 同期纪年 →
              </Link>
              <Link to={`/era/${era.id}`} className={ghostLink}>
                {era.name}详情
              </Link>
            </div>
          </Card>
        </div>
      );
    }

    case 'era': {
      const era = index.eraById.get(resolution.eraId);
      if (!era) return null;
      const regime = index.regimeById.get(era.regimeId);
      const total = era.lastYear - era.firstYear + 1;
      return (
        <Card className="px-5 py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="flex items-baseline gap-2 font-serif text-2xl text-ink">
              {era.name}
              <KindBadge kind={era.kind} />
            </span>
            <span className="text-sm text-ink-muted">
              {regime?.name} · {rulerLine(era.rulerId)}
            </span>
          </div>
          <p className="mt-2 text-sm text-ink-muted">
            {formatYearRange(era.firstYear, era.lastYear)} · 共 {total} 年
          </p>
          {era.note && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{era.note}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={`/era/${era.id}`} className={actionLink}>
              查看逐年列表 →
            </Link>
            <Link to={`/year/${era.firstYear}?era=${era.id}`} className={ghostLink}>
              元年：{formatAdYear(era.firstYear)}
            </Link>
          </div>
        </Card>
      );
    }

    case 'ganzhi': {
      const { ganzhi, years } = resolution;
      if (years.length === 0) {
        return <EmptyState title={`${ganzhi}年：范围内没有对应年份`} />;
      }
      return (
        <section className="space-y-3">
          <h2 className="font-serif text-xl text-ink">
            {ganzhi}年
            <span className="ml-2 text-sm font-sans text-ink-muted">
              共 {years.length} 个年份（{formatYearRange(dataset.meta.range.startYear, dataset.meta.range.endYear)}）
            </span>
          </h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {years.map((y) => {
              const p = primaryAtYear(dataset, y);
              return (
                <li key={y}>
                  <Link
                    to={`/year/${y}`}
                    className="flex h-full flex-col rounded-card border border-line bg-card px-3 py-2 transition-colors hover:border-ring"
                  >
                    <span className="font-serif text-base tabular-nums text-ink">
                      {formatAdYear(y)}
                    </span>
                    <span className="mt-0.5 truncate text-xs text-ink-muted">
                      {p ? formatEraYear(p.era.name, p.n) : '—'}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="text-xs leading-relaxed text-ink-muted">
            干支以正月初一 / 立春为界存在争议，此处按「该年干支」整年展示，仅作参考。
          </p>
        </section>
      );
    }

    case 'ambiguous': {
      const { name, n, candidates } = resolution;
      return (
        <section className="space-y-3">
          <h2 className="font-serif text-xl text-ink">
            「{name}」
            <span className="ml-2 text-sm font-sans text-ink-muted">
              {n === null ? `${candidates.length} 条纪年重名，请选择` : `第 ${n} 年对应 ${candidates.length} 条纪年，请选择`}
            </span>
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
            {candidates.map((c) => {
              const era = index.eraById.get(c.eraId);
              if (!era) return null;
              const regime = index.regimeById.get(era.regimeId);
              if (n === null) {
                return (
                  <li key={c.eraId}>
                    <Link
                      to={`/era/${era.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper-deep/70"
                    >
                      <span className="min-w-0">
                        <span className="block font-serif text-base text-ink">{era.name}</span>
                        <span className="block truncate text-xs text-ink-muted">
                          {regime?.name} · {rulerLine(era.rulerId)}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm text-ink-muted">
                        {formatYearRange(era.firstYear, era.lastYear)}
                      </span>
                    </Link>
                  </li>
                );
              }
              return (
                <li key={c.eraId}>
                  <Link
                    to={c.year !== null ? `/year/${c.year}?era=${era.id}` : `/era/${era.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper-deep/70"
                  >
                    <span className="min-w-0">
                      <span className="block font-serif text-base text-ink">
                        {formatEraYear(era.name, n)}
                      </span>
                      <span className="block truncate text-xs text-ink-muted">
                        {regime?.name} · {rulerLine(era.rulerId)}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      {c.year !== null ? (
                        <span className="font-serif text-base text-ring-deep">
                          {formatAdYear(c.year)}
                        </span>
                      ) : (
                        <span className="text-xs text-ink-muted">年次超出此年号范围</span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      );
    }

    case 'out-of-range': {
      const era = index.eraById.get(resolution.eraId);
      if (!era) return null;
      return (
        <Card className="px-5 py-4">
          <p className="font-serif text-xl text-ink">{outOfRangeMessage(resolution, index)}</p>
          <p className="mt-1 text-sm text-ink-muted">
            你查询的是第 {resolution.n} 年，超出该年号的年次范围（{resolution.min}—{resolution.max}）。
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={`/era/${era.id}`} className={actionLink}>
              查看 {era.name} 详情
            </Link>
            <Link to={`/year/${era.lastYear}?era=${era.id}`} className={ghostLink}>
              末年：{formatEraYear(era.name, resolution.max)}（{formatAdYear(era.lastYear)}）
            </Link>
          </div>
        </Card>
      );
    }

    case 'fuzzy': {
      const items = suggestionsFor(resolution, index, dataset);
      return (
        <Card className="px-5 py-4">
          <p className="text-sm text-ink-muted">没有找到「{resolution.input}」，是不是要找：</p>
          <ul className="mt-2 divide-y divide-line">
            {items.map((s) => (
              <li key={s.key}>
                <Link
                  to={s.to}
                  className="flex items-baseline justify-between gap-3 py-2 transition-colors hover:text-ring"
                >
                  <span className="font-serif text-base text-ink">{s.label}</span>
                  <span className="truncate text-xs text-ink-muted">{s.hint}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      );
    }

    case 'invalid':
      return (
        <EmptyState
          title={`无法识别「${query}」`}
          description="可以输入公元年份（1632、前221）、年号纪年（崇祯五年）、年号名（崇祯）、干支（壬申年）或民国纪年（民国二十年）。"
        />
      );
  }
}
