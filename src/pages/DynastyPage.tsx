import { Link, useParams } from 'react-router';
import { ShareButton } from '../components/ShareButton.tsx';
import { BackLink, Card, LegitimacyBadge } from '../components/ui.tsx';
import { chronicleIndex as index, dataset } from '../data/index.ts';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { formatYearRange } from '../lib/format.ts';
import { erasOfRegime, regimesOfDynasty, rulersOfRegime } from '../lib/lookup.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

export function DynastyPage() {
  const { dynastyId } = useParams();
  const dynasty = dynastyId ? index.dynastyById.get(dynastyId) : undefined;
  const regimes = dynasty ? regimesOfDynasty(dataset, dynasty.id) : [];
  usePageMeta(
    dynasty
      ? {
          title: dynasty.name,
          description: `${dynasty.fullName}（${formatYearRange(dynasty.startYear, dynasty.endYear)}）：${regimes.map((r) => r.name).join('、')}，共 ${regimes.length} 个政权。`,
        }
      : { title: '没有找到这个朝代' },
  );

  if (!dynasty) {
    return <NotFoundPage title="没有找到这个朝代" description={`朝代「${dynastyId ?? ''}」不在数据中。`} />;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <BackLink to="/browse">按朝代浏览</BackLink>
        <header className="space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 tabIndex={-1} className="font-serif text-3xl text-ink outline-none">
              {dynasty.name}
            </h1>
            {dynasty.fullName !== dynasty.name && (
              <span className="text-sm text-ink-muted">{dynasty.fullName}</span>
            )}
            <span className="rounded-full bg-ring-soft px-2 py-0.5 text-xs leading-none text-ring-deep">
              {dynasty.period}
            </span>
            <ShareButton className="ml-auto self-center" />
          </div>
          <p className="text-sm text-ink-muted">
            {formatYearRange(dynasty.startYear, dynasty.endYear)} · {regimes.length} 个政权
          </p>
          {dynasty.note && <p className="text-sm leading-relaxed text-ink-muted">{dynasty.note}</p>}
        </header>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-medium tracking-wide text-ink-muted">政权</h2>
        <ul className="space-y-2">
          {regimes.map((regime) => {
            const rulers = rulersOfRegime(dataset, regime.id);
            const eras = erasOfRegime(dataset, regime.id);
            return (
              <li key={regime.id}>
                <Card className="transition-colors hover:border-ring">
                  <Link to={`/regime/${regime.id}`} className="block px-4 py-3">
                    <span className="flex flex-wrap items-baseline gap-2">
                      <span className="font-serif text-lg text-ink">{regime.name}</span>
                      <LegitimacyBadge legitimacy={regime.legitimacy} />
                      <span className="ml-auto shrink-0 text-xs tabular-nums text-ink-muted">
                        {formatYearRange(regime.startYear, regime.endYear)}
                      </span>
                    </span>
                    <span className="mt-1 block text-xs text-ink-muted">
                      {rulers.length} 位帝王 · {eras.length} 条纪年
                    </span>
                    {regime.note && (
                      <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
                        {regime.note}
                      </span>
                    )}
                  </Link>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
