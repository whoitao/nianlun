import { useState } from 'react';
import type { FormEvent } from 'react';
import { chronicleIndex } from '../data/index.ts';
import { resolveJumpInput, type TimelineRange } from '../lib/timeline.ts';

interface TimelineControlsProps {
  range: TimelineRange;
  span: number;
  canDecreaseSpan: boolean;
  canIncreaseSpan: boolean;
  onZoom: (delta: number) => void;
  onJump: (year: number) => void;
}

const buttonClass =
  'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-line-strong bg-card px-1.5 text-xs text-ink transition-colors hover:border-ring hover:text-ring-deep disabled:cursor-not-allowed disabled:opacity-40 sm:h-7 sm:min-w-7';

export function TimelineControls({
  range,
  span,
  canDecreaseSpan,
  canIncreaseSpan,
  onZoom,
  onJump,
}: TimelineControlsProps) {
  const [input, setInput] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = resolveJumpInput(input, chronicleIndex, range);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setMessage(null);
    onJump(result.year);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={buttonClass}
          onClick={() => onZoom(-1)}
          disabled={!canDecreaseSpan}
          aria-label="减小视窗跨度"
        >
          －
        </button>
        <span className="text-xs tabular-nums text-ink-muted">视窗跨度 {span} 年</span>
        <button
          type="button"
          className={buttonClass}
          onClick={() => onZoom(1)}
          disabled={!canIncreaseSpan}
          aria-label="增大视窗跨度"
        >
          ＋
        </button>
      </div>

      <form onSubmit={handleSubmit} className="ml-auto flex items-center gap-2">
        <input
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setMessage(null);
          }}
          aria-label="跳转到公元年份"
          placeholder="如 1632、前841"
          inputMode="numeric"
          className="h-9 w-16 rounded-lg border border-line-strong bg-card px-2 text-xs text-ink placeholder:text-ink-muted sm:h-7"
        />
        <button type="submit" className={buttonClass}>
          定位
        </button>
      </form>

      {message && (
        <p aria-live="polite" className="w-full text-xs text-rebel">
          {message}
        </p>
      )}
    </div>
  );
}
