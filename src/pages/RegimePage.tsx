import { Link, useParams } from 'react-router';
import { ShareButton } from '../components/ShareButton.tsx';
import { BackLink, KindBadge, LegitimacyBadge } from '../components/ui.tsx';
import { chronicleIndex as index, dataset } from '../data/index.ts';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { formatYearRange } from '../lib/format.ts';
import { eraYearRange } from '../lib/convert.ts';
import { dynastyOfRegime, erasOfRegime, erasOfRuler, rulersOfRegime } from '../lib/lookup.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

export function RegimePage() {
  const { regimeId } = useParams();
  const regime = regimeId ? index.regimeById.get(regimeId) : undefined;
  const dynasty = regime ? dynastyOfRegime(dataset, regime) : undefined;
  const rulers = regime ? rulersOfRegime(dataset, regime.id) : [];
  const eras = regime ? erasOfRegime(dataset, regime.id) : [];
  usePageMeta(
    regime
      ? {
          title: regime.name,
          description: `${dynasty ? `${dynasty.name} · ` : ''}${regime.name}（${formatYearRange(regime.startYear, regime.endYear)}）：${rulers.length} 位帝王、${eras.length} 条纪年的时间线与列表。`,
        }
      : { title: '没有找到这个政权' },
  );

  if (!regime) {
    return <NotFoundPage title="没有找到这个政权" description={`政权「${regimeId ?? ''}」不在数据中。`} />;
  }

  return (
    <div
      className={
        rulers.length > 0
          ? 'space-y-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0'
          : 'space-y-6'
      }
    >
      <div className="space-y-3 lg:col-span-2">
        {dynasty && <BackLink to={`/dynasty/${dynasty.id}`}>{dynasty.period} · {dynasty.name}</BackLink>}
        <header className="space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 tabIndex={-1} className="font-serif text-3xl text-ink outline-none">
              {regime.name}
            </h1>
            <LegitimacyBadge legitimacy={regime.legitimacy} />
            {dynasty && (
              <Link
                to={`/dynasty/${dynasty.id}`}
                className="text-sm text-ink-muted transition-colors hover:text-ring"
              >
                {dynasty.fullName !== dynasty.name ? dynasty.fullName : dynasty.name}
              </Link>
            )}
            <ShareButton className="ml-auto self-center" />
          </div>
          <p className="text-sm text-ink-muted">
            {formatYearRange(regime.startYear, regime.endYear)} · {rulers.length} 位帝王 ·{' '}
            {eras.length} 条纪年
          </p>
          {regime.note && <p className="text-sm leading-relaxed text-ink-muted">{regime.note}</p>}
        </header>
      </div>

      {rulers.length > 0 && (
        <section className="space-y-2 lg:sticky lg:top-20">
          <h2 className="text-base font-medium tracking-wide text-ink-muted">帝王</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
            {rulers.map((ruler) => {
              const rulerEras = erasOfRuler(dataset, ruler.id);
              return (
                <li
                  key={ruler.id}
                  className="px-4 py-3 transition-colors hover:bg-paper-deep/70"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="font-serif text-base text-ink">
                      {ruler.name}
                      {ruler.personalName && (
                        <span className="ml-1.5 font-sans text-xs text-ink-muted">
                          {ruler.personalName}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                      {formatYearRange(ruler.reignStart, ruler.reignEnd)}
                    </span>
                  </div>
                  {rulerEras.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs">
                      {rulerEras.map((era) => (
                        <Link
                          key={era.id}
                          to={`/era/${era.id}`}
                          className="text-ring underline-offset-2 hover:underline"
                        >
                          {era.name}
                          <span className="ml-0.5 text-ink-muted">
                            （{formatYearRange(era.firstYear, era.lastYear)}）
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {ruler.note && <p className="mt-1 text-xs leading-relaxed text-ink-muted">{ruler.note}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-base font-medium tracking-wide text-ink-muted">纪年时间线</h2>
        {eras.length === 0 ? (
          <p className="rounded-card border border-dashed border-line px-4 py-4 text-sm text-ink-muted">
            该政权未单列年号纪年（沿用他朝年号或无年号）。
          </p>
        ) : (
          <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
            {eras.map((era) => {
              const ruler = era.rulerId ? index.rulerById.get(era.rulerId) : undefined;
              const total = era.lastYear - era.firstYear + 1;
              return (
                <li key={era.id}>
                  <Link
                    to={`/era/${era.id}`}
                    className="flex items-baseline justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper-deep/70"
                  >
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-baseline gap-x-1.5 font-serif text-base text-ink">
                        {era.name}
                        <KindBadge kind={era.kind} />
                        {ruler && <span className="font-sans text-xs text-ink-muted">{ruler.name}</span>}
                      </span>
                      <span className="mt-0.5 block text-xs tabular-nums text-ink-muted">
                        {formatYearRange(era.firstYear, era.lastYear)} · 共 {total} 年
                        {era.kind === 'ruler' && eraYearRange(era).min !== 1
                          ? `（年次 ${eraYearRange(era).min}—${eraYearRange(era).max}）`
                          : ''}
                      </span>
                      {era.note && (
                        <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                          {era.note}
                        </span>
                      )}
                    </span>
                    <span aria-hidden="true" className="shrink-0 text-xs text-ink-muted">
                      →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
