import { Link, useParams, useSearchParams } from 'react-router';
import { EmptyState } from '../components/EmptyState.tsx';
import { ShareButton } from '../components/ShareButton.tsx';
import { RegimeGroup } from '../components/RegimeGroup.tsx';
import { YearNav } from '../components/YearNav.tsx';
import { Card } from '../components/ui.tsx';
import { chronicleIndex as index, dataset } from '../data/index.ts';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { ganzhiOf } from '../lib/convert.ts';
import { formatAdYear, formatAdYearLong, formatEraYear, formatYearRange } from '../lib/format.ts';
import { groupByLegitimacy, isYearCovered, yearEntries } from '../lib/lookup.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

export function parseYearParam(raw: string | undefined): number | null {
  if (!raw || !/^-?\d+$/.test(raw)) return null;
  const year = Number(raw);
  if (!Number.isSafeInteger(year) || year === 0 || Math.abs(year) > 9999) return null;
  return year;
}

function yearMeta(year: number) {
  const { ganzhi, zodiac } = ganzhiOf(year);
  const label = `公元 ${year < 0 ? `前${-year}` : year} 年`;
  const list = yearEntries(dataset, year)
    .slice(0, 8)
    .map((e) => `${e.regime.name}·${formatEraYear(e.era.name, e.n)}`)
    .join('、');
  return {
    title: label,
    description: `${label}（${ganzhi}年，${zodiac}）：${list || '超出收录范围，无年号纪年'}。`,
  };
}

export function YearPage() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const year = parseYearParam(params.year);
  usePageMeta(year !== null ? yearMeta(year) : { title: '无效的年份' });

  if (year === null) {
    return (
      <NotFoundPage
        title="无效的年份"
        description={`年份需为不含 0 的整数（如 /year/1632、/year/-841）；收录范围为公元前 ${-dataset.meta.range.startYear} 年—公元 ${dataset.meta.range.endYear} 年，超出范围时仅展示公元年份。`}
      />
    );
  }

  const { ganzhi, zodiac } = ganzhiOf(year);
  const covered = isYearCovered(index, year);
  const entries = yearEntries(dataset, year);
  const groups = groupByLegitimacy(entries);
  const highlightedId = searchParams.get('era') ?? undefined;
  const highlighted = highlightedId ? entries.find((e) => e.era.id === highlightedId) : undefined;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h1
            tabIndex={-1}
            className="font-serif text-2xl text-ink outline-none sm:text-3xl"
          >
            {formatAdYearLong(year)}
            <span className="ml-2 text-base font-normal text-ink-muted sm:text-lg">
              {ganzhi}年（{zodiac}）
            </span>
          </h1>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={`/timeline?year=${year}`}
              className="mt-1 inline-flex shrink-0 items-center rounded-lg border border-line bg-card px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-ring hover:text-ring-deep"
            >
              在时间轴上查看
            </Link>
            <ShareButton className="mt-1" />
          </div>
        </div>
        {!covered && entries.length === 0 && (
          <p className="text-sm text-ink-muted">
            该年份超出收录范围（公元前 {-dataset.meta.range.startYear} 年—{dataset.meta.range.endYear} 年），无年号纪年。
          </p>
        )}
      </header>

      {highlighted && (
        <Card className="border-ring/50 px-5 py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="font-serif text-xl text-ink">
              {highlighted.regime.name} · {formatEraYear(highlighted.era.name, highlighted.n)}
            </span>
            <span className="text-sm text-ink-muted">
              {highlighted.ruler
                ? `${highlighted.ruler.name}${highlighted.ruler.personalName ? ` ${highlighted.ruler.personalName}` : ''}`
                : highlighted.regime.name}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            {highlighted.era.name}元年 = {formatAdYear(highlighted.era.firstYear)}，共{' '}
            {highlighted.era.lastYear - highlighted.era.firstYear + 1} 年（
            {formatYearRange(highlighted.era.firstYear, highlighted.era.lastYear)}）
          </p>
          {highlighted.era.note && (
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{highlighted.era.note}</p>
          )}
          <div className="mt-3">
            <Link
              to={`/era/${highlighted.era.id}`}
              className="text-sm text-ring underline-offset-4 hover:underline"
            >
              查看 {highlighted.era.name} 逐年列表 →
            </Link>
          </div>
        </Card>
      )}

      {entries.length === 0 ? (
        <EmptyState
          title={covered ? '该年份暂无纪年数据' : '无年号纪年'}
          description={
            covered
              ? '数据校验应保证收录范围内无缺口，请反馈此问题。'
              : `公元 ${dataset.meta.range.endYear} 年之后（及公元前 ${-dataset.meta.range.startYear} 年之前）不在本应用收录范围内。`
          }
        >
          <div className="flex flex-wrap justify-center gap-2 text-sm">
            <Link
              to="/year/1949"
              className="rounded-lg border border-line px-3 py-1.5 text-ink transition-colors hover:border-ring hover:text-ring-deep"
            >
              查看 1949 年
            </Link>
            <Link
              to="/browse"
              className="rounded-lg border border-line px-3 py-1.5 text-ink transition-colors hover:border-ring hover:text-ring-deep"
            >
              按朝代浏览
            </Link>
          </div>
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <RegimeGroup
              key={g.legitimacy}
              testId={`group-${g.legitimacy}`}
              title={g.label}
              entries={g.entries}
              year={year}
              highlightedEraId={highlighted?.era.id}
              collapsible={g.legitimacy === 'rebel'}
              defaultOpen={g.legitimacy !== 'rebel' || highlighted?.regime.legitimacy === 'rebel'}
            />
          ))}

          <p className="text-xs leading-relaxed text-ink-muted">
            纪年按农历年对应到公元年，不精确到月日；改元当年可能并存新旧年号，分裂时期多政权并列展示。
          </p>
        </div>
      )}

      <YearNav year={year} />
    </div>
  );
}
