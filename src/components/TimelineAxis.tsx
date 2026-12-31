import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { cn } from '../lib/cn.ts';
import { formatAdYearLong, formatYearRange } from '../lib/format.ts';
import { periodColor } from '../lib/periodColor.ts';
import {
  EPOCH_BOUNDARY_CHRONO,
  chronoAtOffset,
  clampChrono,
  offsetOfChrono,
  pxPerYear,
  segmentAtYear,
  segmentChronoBounds,
  segmentsInView,
  ticksInView,
  viewStartChrono,
  yearAtChrono,
  yearToChrono,
  type TimelineRange,
  type TimelineSegment,
} from '../lib/timeline.ts';

const DRAG_THRESHOLD = 4;
const MIN_SEGMENT_SIZE = 2;
const LABEL_MIN_SIZE = 20;
const RANGE_LABEL_MIN_SIZE = 36;

interface TimelineAxisProps {
  range: TimelineRange;
  segments: TimelineSegment[];
  centerChrono: number;
  selectedYear: number;
  span: number;
  valueText: string;
  onPan: (centerChrono: number) => void;
  onJump: (year: number) => void;
  onZoom: (delta: number) => void;
}

function capturePointer(el: HTMLElement, pointerId: number, capture: boolean): void {
  try {
    if (capture) el.setPointerCapture?.(pointerId);
    else el.releasePointerCapture?.(pointerId);
  } catch {
    // 合成事件没有活动指针，忽略即可
  }
}

function tickLabel(year: number): string {
  if (year < 0) return `前${-year}`;
  if (year === 1) return '公元元年';
  return `${year}`;
}

export function TimelineAxis({
  range,
  segments,
  centerChrono,
  selectedYear,
  span,
  valueText,
  onPan,
  onJump,
  onZoom,
}: TimelineAxisProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(480);
  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState<{ y: number; year: number; name: string } | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    startCenter: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () => {
      const next = el.getBoundingClientRect().height;
      if (next > 0) setHeight(next);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const latest = useRef({ centerChrono, span, height, range, onPan });
  useEffect(() => {
    latest.current = { centerChrono, span, height, range, onPan };
  });

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const handleWheel = (event: WheelEvent) => {
      const current = latest.current;
      const raw =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (raw === 0) return;
      const px =
        event.deltaMode === 1 ? raw * 16 : event.deltaMode === 2 ? raw * current.height : raw;
      const ppy = pxPerYear(current.height, current.span);
      if (ppy <= 0) return;
      const next = clampChrono(current.centerChrono + px / ppy, current.range);
      // 到达轴两端后不再拦截，把滚轮交还给页面滚动
      if (next === current.centerChrono) return;
      event.preventDefault();
      current.onPan(next);
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const ppy = pxPerYear(height, span);
  const viewStart = viewStartChrono(centerChrono, span);
  const visible = segmentsInView(segments, viewStart, span);
  const { ticks } = ticksInView(viewStart, span, ppy, range);
  const boundaryY = offsetOfChrono(EPOCH_BOUNDARY_CHRONO, viewStart, ppy);
  const boundaryVisible = boundaryY >= 0 && boundaryY <= height;

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startCenter: centerChrono,
      moved: false,
    };
    capturePointer(event.currentTarget, event.pointerId, true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag) {
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.abs(dy) < DRAG_THRESHOLD) return;
      if (!drag.moved) {
        drag.moved = true;
        setDragging(true);
      }
      setHover(null);
      if (ppy > 0) onPan(clampChrono(drag.startCenter - dy / ppy, range));
      return;
    }
    if (event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const y = event.clientY - rect.top;
    if (y < 0 || y > rect.height) {
      setHover(null);
      return;
    }
    const year = yearAtChrono(chronoAtOffset(y, viewStart, ppy), range);
    const segment = segmentAtYear(segments, year);
    setHover({ y, year, name: segment?.name ?? '' });
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    capturePointer(event.currentTarget, event.pointerId, false);
    if (drag.moved) {
      setDragging(false);
      return;
    }
    if (ppy <= 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const y = event.clientY - rect.top;
    onJump(yearAtChrono(chronoAtOffset(y, viewStart, ppy), range));
  };

  const handlePointerCancel = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 1;
    const base = yearToChrono(selectedYear);
    let target: number;
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowLeft':
        target = base - step;
        break;
      case 'ArrowDown':
      case 'ArrowRight':
        target = base + step;
        break;
      case 'PageUp':
        target = base - 100;
        break;
      case 'PageDown':
        target = base + 100;
        break;
      case 'Home':
        target = yearToChrono(range.startYear);
        break;
      case 'End':
        target = yearToChrono(range.endYear);
        break;
      case '+':
      case '=':
        event.preventDefault();
        onZoom(1);
        return;
      case '-':
      case '_':
        event.preventDefault();
        onZoom(-1);
        return;
      default:
        return;
    }
    event.preventDefault();
    onJump(yearAtChrono(target, range));
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="公元纪年时间轴"
      aria-orientation="vertical"
      aria-valuemin={range.startYear}
      aria-valuemax={range.endYear}
      aria-valuenow={selectedYear}
      aria-valuetext={valueText}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={() => setHover(null)}
      className={cn(
        'relative h-[510px] select-none overflow-hidden border border-line bg-card touch-none sm:h-[530px]',
        dragging ? 'cursor-grabbing' : 'cursor-grab',
      )}
    >
      <div className="absolute inset-y-0 left-0 right-14 border-r border-line/70">
        {visible.map((segment) => {
          const bounds = segmentChronoBounds(segment);
          const top = offsetOfChrono(bounds.start, viewStart, ppy);
          const heightPx = Math.max(MIN_SEGMENT_SIZE, (bounds.end - bounds.start) * ppy);
          return (
            <div
              key={segment.key}
              className="absolute inset-x-0 overflow-hidden border-b border-line/60"
              style={{
                top,
                height: heightPx,
                backgroundColor: periodColor(segment.period, segment.tone),
              }}
            >
              {heightPx >= LABEL_MIN_SIZE && (
                <span className="flex h-full flex-col justify-center px-2 leading-tight">
                  <span className="truncate font-serif text-xs text-ink">{segment.name}</span>
                  {heightPx >= RANGE_LABEL_MIN_SIZE && (
                    <span className="truncate text-xs tabular-nums text-ink">
                      {formatYearRange(segment.startYear, segment.endYear)}
                    </span>
                  )}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="absolute inset-y-0 right-0 w-14">
        {ticks.map((tick) => {
          const y = offsetOfChrono(tick.chrono, viewStart, ppy);
          const hideLabel = boundaryVisible && (tick.year === -1 || tick.year === 1);
          return (
            <span key={tick.chrono} className="absolute left-0 right-0" style={{ top: y }}>
              <span
                className={cn('block h-px', tick.major ? 'w-2.5 bg-ink-muted' : 'w-1.5 bg-line')}
              />
              {tick.major && !hideLabel && (
                <span className="absolute left-3 top-0 -translate-y-1/2 whitespace-nowrap text-xs tabular-nums text-ink-muted">
                  {tickLabel(tick.year)}
                </span>
              )}
            </span>
          );
        })}
      </div>

      {boundaryVisible && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 h-px bg-ring/60"
            style={{ top: boundaryY }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1 -translate-y-full pb-0.5 text-xs leading-none text-ring-deep"
            style={{ top: boundaryY }}
          >
            公元前
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1 pt-0.5 text-xs leading-none text-ring-deep"
            style={{ top: boundaryY }}
          >
            公元后
          </span>
        </>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-ring-deep"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 border-y-4 border-l-4 border-y-transparent border-l-ring-deep"
      />
      <span className="pointer-events-none absolute right-16 top-1/2 -translate-y-1/2 rounded-full bg-ring-deep px-2 py-0.5 text-xs leading-none tabular-nums text-card">
        {formatAdYearLong(selectedYear)}
      </span>

      {hover && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 h-px bg-ink/40"
            style={{ top: hover.y }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-16 z-10 -translate-y-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-xs text-card"
            style={{ top: hover.y }}
          >
            {formatAdYearLong(hover.year)}
            {hover.name ? ` · ${hover.name}` : ''}
          </span>
        </>
      )}
    </div>
  );
}
