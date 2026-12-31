import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { chronicleIndex as index, dataset } from '../data/index.ts';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { cn } from '../lib/cn.ts';
import { BRANCHES, STEMS, ganzhiYearsInRanges, isValidGanzhi } from '../lib/convert.ts';
import { formatAdYear, formatEraYear, formatYearRange } from '../lib/format.ts';
import { primaryAtYear } from '../lib/lookup.ts';

const BRANCH_ZODIAC: Record<string, string> = {
  子: '🐭',
  丑: '🐮',
  寅: '🐯',
  卯: '🐰',
  辰: '🐉',
  巳: '🐍',
  午: '🐴',
  未: '🐑',
  申: '🐵',
  酉: '🐔',
  戌: '🐶',
  亥: '🐷',
};

const triggerClass =
  'flex h-9 w-24 cursor-pointer items-center justify-between gap-2 rounded-lg border border-line-strong bg-card pl-3 pr-2 font-serif text-base text-ink transition-colors hover:border-ring';

const optionClass = (active: boolean) =>
  cn(
    'flex h-9 w-full items-center px-3 text-left font-serif text-base transition-colors disabled:cursor-not-allowed disabled:opacity-40',
    active ? 'bg-ring-soft text-ring-deep' : 'text-ink hover:bg-paper-deep/70',
  );

function SelectChevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="size-4 shrink-0 text-ink-muted"
    >
      <path d="M5 7.5 10 12.5 15 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface GanzhiSelectProps {
  label: string;
  value: string | null;
  options: { value: string; text: string; disabled: boolean }[];
  onChange: (value: string | null) => void;
}

function GanzhiSelect({ label, value, options, onChange }: GanzhiSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  const current = options.find((option) => option.value === value);

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className={triggerClass}
      >
        <span className={current ? 'text-ink' : 'text-ink-muted'}>
          {current ? current.text : '请选择'}
        </span>
        <SelectChevron />
      </button>

      {open && (
        <ul
          id={listId}
          className="absolute left-0 top-full z-30 w-full rounded-lg border border-line-strong bg-card shadow-lg"
        >
          <li>
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
              className={optionClass(value === null)}
            >
              请选择
            </button>
          </li>
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                disabled={option.disabled}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={optionClass(value === option.value)}
              >
                {option.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function GanzhiPage() {
  usePageMeta({
    title: '甲子',
    description: `点选天干与地支，查看 ${formatYearRange(dataset.meta.range.startYear, dataset.meta.range.endYear)} 范围内对应的全部公元年份。`,
  });

  const [stem, setStem] = useState<string | null>(null);
  const [branch, setBranch] = useState<string | null>(null);

  const term = stem && branch ? stem + branch : null;
  const valid = term !== null && isValidGanzhi(term);
  const years = useMemo(
    () => (term && valid ? ganzhiYearsInRanges(index.coveredRanges, term) : []),
    [term, valid],
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h1 tabIndex={-1} className="font-serif text-3xl text-ink outline-none">
            甲子
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-ink-muted">天干</span>
            <GanzhiSelect
              label="天干"
              value={stem}
              options={STEMS.map((s) => ({
                value: s,
                text: s,
                disabled: branch !== null && !isValidGanzhi(s + branch),
              }))}
              onChange={setStem}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-ink-muted">地支</span>
            <GanzhiSelect
              label="地支"
              value={branch}
              options={BRANCHES.map((b) => ({
                value: b,
                text: `${b} ${BRANCH_ZODIAC[b]}`,
                disabled: stem !== null && !isValidGanzhi(stem + b),
              }))}
              onChange={setBranch}
            />
          </div>
        </div>
      </header>

      <section className="space-y-3">
        {term === null ? (
          <p className="text-sm text-ink-muted">请先选择天干与地支。</p>
        ) : !valid ? (
          <p className="text-sm text-ink-muted">
            「{term}」不是合法的干支组合（天干与地支需同奇偶，即 60 甲子之一）。
          </p>
        ) : years.length === 0 ? (
          <p className="text-sm text-ink-muted">{term}年：范围内没有对应年份。</p>
        ) : (
          <>
            <h2 className="font-serif text-xl text-ink">
              {term}年
              <span className="ml-2 text-sm font-sans text-ink-muted">
                共 {years.length} 个年份（{formatYearRange(dataset.meta.range.startYear, dataset.meta.range.endYear)}）
              </span>
            </h2>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {years.map((y) => {
                const primary = primaryAtYear(dataset, y);
                return (
                  <li key={y}>
                    <Link
                      to={`/year/${y}`}
                      className="flex h-full flex-col rounded-card border border-line bg-card px-3 py-2 transition-colors hover:border-ring"
                    >
                      <span className="font-serif text-base tabular-nums text-ink">{formatAdYear(y)}</span>
                      <span className="mt-0.5 truncate text-xs text-ink-muted">
                        {primary ? formatEraYear(primary.era.name, primary.n) : '—'}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs leading-relaxed text-ink-muted">
              干支以正月初一 / 立春为界存在争议，此处按「该年干支」整年展示，仅作参考。
            </p>
          </>
        )}
      </section>
    </div>
  );
}
