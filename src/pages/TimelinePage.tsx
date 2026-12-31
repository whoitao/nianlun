import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { TimelineAxis } from '../components/TimelineAxis.tsx';
import { TimelineControls } from '../components/TimelineControls.tsx';
import { TimelineDetail } from '../components/TimelineDetail.tsx';
import { TimelineOverview } from '../components/TimelineOverview.tsx';
import { Card } from '../components/ui.tsx';
import { dataset } from '../data/index.ts';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { formatAdYearLong, formatEraYear } from '../lib/format.ts';
import { yearEntries } from '../lib/lookup.ts';
import {
  DEFAULT_SPAN_INDEX,
  ZOOM_SPANS,
  buildSegments,
  clampChrono,
  parseTimelineYear,
  timelineRange,
  yearAtChrono,
  yearToChrono,
} from '../lib/timeline.ts';

const JUMP_DURATION = 220;
const URL_SYNC_DELAY = 200;
const DEFAULT_YEAR = 1044;

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function TimelinePage() {
  const [searchParams] = useSearchParams();
  const paramYear = searchParams.get('year');
  const range = useMemo(() => timelineRange(dataset), []);
  const segments = useMemo(() => buildSegments(dataset, range), [range]);
  const [spanIndex, setSpanIndex] = useState(DEFAULT_SPAN_INDEX);
  const [view, setView] = useState(() => {
    const year = parseTimelineYear(paramYear, range) ?? DEFAULT_YEAR;
    return { centerChrono: yearToChrono(year), selectedYear: year };
  });

  const span = ZOOM_SPANS[spanIndex];
  const viewRef = useRef(view);
  const rafRef = useRef<number | null>(null);
  const lastParam = useRef(paramYear);

  useEffect(() => {
    viewRef.current = view;
  });

  const canonical = useMemo(
    () => new URL(import.meta.env.BASE_URL, window.location.origin).toString(),
    [],
  );

  usePageMeta({
    title: '时间轴',
    description: `以公元纪年为基准滚动浏览中国历史朝代（${formatAdYearLong(range.startYear)}—${formatAdYearLong(range.endYear)}），定位某年查看所属朝代与当年纪年。`,
    canonical,
  });

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => cancelAnimation, [cancelAnimation]);

  const panTo = useCallback(
    (centerChrono: number) => {
      cancelAnimation();
      const next = clampChrono(centerChrono, range);
      setView({ centerChrono: next, selectedYear: yearAtChrono(next, range) });
    },
    [cancelAnimation, range],
  );

  const jumpTo = useCallback(
    (year: number, animate = true) => {
      cancelAnimation();
      const target = clampChrono(yearToChrono(year), range);
      const selectedYear = yearAtChrono(target, range);
      const from = viewRef.current.centerChrono;
      if (!animate || from === target || prefersReducedMotion()) {
        setView({ centerChrono: target, selectedYear });
        return;
      }
      setView((prev) => ({ ...prev, selectedYear }));
      const start = performance.now();
      const stepFrame = (now: number) => {
        const progress = Math.min(1, (now - start) / JUMP_DURATION);
        const eased = 1 - (1 - progress) ** 3;
        if (progress < 1) {
          setView((prev) => ({ ...prev, centerChrono: from + (target - from) * eased }));
          rafRef.current = requestAnimationFrame(stepFrame);
        } else {
          rafRef.current = null;
          setView({ centerChrono: target, selectedYear });
        }
      };
      rafRef.current = requestAnimationFrame(stepFrame);
    },
    [cancelAnimation, range],
  );

  // 浏览器前进/后退或外部链接带来新的 year 参数时同步定位
  useEffect(() => {
    if (paramYear === lastParam.current) return;
    lastParam.current = paramYear;
    const year = parseTimelineYear(paramYear, range);
    if (year !== null) jumpTo(year, false);
  }, [paramYear, range, jumpTo]);

  const { selectedYear } = view;

  // 用原生 replaceState 写回，避免触发 Layout 在路由变化时的滚动到顶与标题聚焦
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const url = new URL(window.location.href);
      if (url.searchParams.get('year') === String(selectedYear)) return;
      url.searchParams.set('year', String(selectedYear));
      window.history.replaceState(window.history.state, '', url);
    }, URL_SYNC_DELAY);
    return () => window.clearTimeout(timer);
  }, [selectedYear]);

  const handleZoom = useCallback((delta: number) => {
    setSpanIndex((prev) => Math.min(ZOOM_SPANS.length - 1, Math.max(0, prev + delta)));
  }, []);

  const entries = useMemo(() => yearEntries(dataset, selectedYear), [selectedYear]);
  const primary = entries[0];
  const valueText = primary
    ? `${formatAdYearLong(selectedYear)}，${primary.dynasty?.name ?? primary.regime.name}，${formatEraYear(primary.era.name, primary.n)}`
    : `${formatAdYearLong(selectedYear)}，暂无纪年`;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)] lg:gap-4">
        <h1 tabIndex={-1} className="font-serif text-2xl text-ink outline-none sm:text-3xl">
          时间轴
        </h1>
        <TimelineControls
          range={range}
          span={span}
          canDecreaseSpan={spanIndex > 0}
          canIncreaseSpan={spanIndex < ZOOM_SPANS.length - 1}
          onZoom={handleZoom}
          onJump={jumpTo}
        />
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)] lg:items-start">
        <Card as="section" className="px-3 py-4 sm:px-4 lg:order-2">
          <div className="flex items-stretch gap-3">
            <div className="min-w-0 flex-1">
              <TimelineAxis
                range={range}
                segments={segments}
                centerChrono={view.centerChrono}
                selectedYear={selectedYear}
                span={span}
                valueText={valueText}
                onPan={panTo}
                onJump={jumpTo}
                onZoom={handleZoom}
              />
            </div>
            <TimelineOverview
              range={range}
              segments={segments}
              centerChrono={view.centerChrono}
              selectedYear={selectedYear}
              span={span}
              onPan={panTo}
              onJump={jumpTo}
            />
          </div>
        </Card>

        <TimelineDetail year={selectedYear} entries={entries} className="lg:order-1" />
      </div>
    </div>
  );
}
