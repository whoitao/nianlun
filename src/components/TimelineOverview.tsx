import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { cn } from '../lib/cn.ts';
import { formatYearShort } from '../lib/format.ts';
import { periodColor } from '../lib/periodColor.ts';
import {
  chronoToYear,
  clampChrono,
  segmentChronoBounds,
  viewStartChrono,
  yearToChrono,
  type TimelineRange,
  type TimelineSegment,
} from '../lib/timeline.ts';

const DRAG_THRESHOLD = 4;

interface TimelineOverviewProps {
  range: TimelineRange;
  segments: TimelineSegment[];
  centerChrono: number;
  selectedYear: number;
  span: number;
  onPan: (centerChrono: number) => void;
  onJump: (year: number) => void;
}

export function TimelineOverview({
  range,
  segments,
  centerChrono,
  selectedYear,
  span,
  onPan,
  onJump,
}: TimelineOverviewProps) {
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ pointerId: number; startY: number; moved: boolean } | null>(null);

  const minChrono = yearToChrono(range.startYear);
  const maxChrono = yearToChrono(range.endYear);
  const total = maxChrono - minChrono + 1;
  const origin = minChrono - 0.5;
  const ratio = (chrono: number) => (chrono - origin) / total;
  const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

  const windowTop = clamp01(ratio(viewStartChrono(centerChrono, span)));
  const windowBottom = clamp01(ratio(viewStartChrono(centerChrono, span) + span));
  const markerTop = clamp01(ratio(yearToChrono(selectedYear)));

  const centerAt = (el: HTMLElement, clientY: number) => {
    const rect = el.getBoundingClientRect();
    const fraction = rect.height > 0 ? (clientY - rect.top) / rect.height : 0;
    return clampChrono(Math.floor(origin + fraction * total + 0.5), range);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragRef.current = { pointerId: event.pointerId, startY: event.clientY, moved: false };
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // 合成事件没有活动指针，忽略即可
    }
    onJump(chronoToYear(centerAt(event.currentTarget, event.clientY)));
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (!drag.moved && Math.abs(event.clientY - drag.startY) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      drag.moved = true;
      setDragging(true);
    }
    onPan(centerAt(event.currentTarget, event.clientY));
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // 合成事件没有活动指针，忽略即可
    }
    if (drag.moved) setDragging(false);
  };

  const handlePointerCancel = () => {
    dragRef.current = null;
    setDragging(false);
  };

  return (
    <div className="relative flex w-8 shrink-0 flex-col">
      <span className="absolute -top-3 right-0 text-xs leading-none tabular-nums text-ink-muted">
        {formatYearShort(range.startYear)}
      </span>
      <div
        aria-hidden="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className={cn(
          'relative w-full flex-1 select-none overflow-hidden border border-line bg-paper-deep/50 touch-none',
          dragging ? 'cursor-grabbing' : 'cursor-grab',
        )}
      >
        {segments.map((segment) => {
          const bounds = segmentChronoBounds(segment);
          const top = clamp01(ratio(bounds.start)) * 100;
          const heightPercent = Math.max(0, (ratio(bounds.end) - ratio(bounds.start)) * 100);
          return (
            <span
              key={segment.key}
              className="absolute inset-x-0 border-b border-line/50"
              style={{
                top: `${top}%`,
                height: `${heightPercent}%`,
                minHeight: 1,
                backgroundColor: periodColor(segment.period, segment.tone),
              }}
            />
          );
        })}
        <span
          className="pointer-events-none absolute inset-x-0 rounded border border-ring-deep/70 bg-ring/10"
          style={{
            top: `${windowTop * 100}%`,
            height: `${Math.max(1, (windowBottom - windowTop) * 100)}%`,
          }}
        />
        <span
          className="pointer-events-none absolute inset-x-0 h-px bg-ring-deep"
          style={{ top: `${markerTop * 100}%` }}
        />
      </div>
      <span className="absolute -bottom-3 right-0 text-xs leading-none tabular-nums text-ink-muted">
        {formatYearShort(range.endYear)}
      </span>
    </div>
  );
}
