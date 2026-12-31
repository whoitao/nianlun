import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { chronicleIndex } from '../data/index.ts';
import { useSearch } from '../hooks/useSearch.ts';
import { cn } from '../lib/cn.ts';
import { parse } from '../lib/parse.ts';
import { resolveTarget } from '../lib/search.ts';

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  /** 回车/提交时若无法直接确定目标（重名、干支、错别字、越界、非法），交由父组件原地展示结果 */
  onSubmitFallback?: (value: string) => void;
  autoFocus?: boolean;
  size?: 'lg' | 'md';
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export function SearchBox({
  value,
  onChange,
  onSubmitFallback,
  autoFocus = false,
  size = 'lg',
  placeholder = '输入公元年或历史纪年，如 1632、崇祯五年',
  ariaLabel = '搜索公元年份或历史纪年',
  className,
}: SearchBoxProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const { suggestions } = useSearch(value);
  const showList = open && value.trim() !== '' && suggestions.length > 0;

  useEffect(() => {
    setActive(-1);
  }, [suggestions]);

  const go = (to: string) => {
    setOpen(false);
    setActive(-1);
    navigate(to);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown') {
      if (suggestions.length === 0) return;
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % suggestions.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      if (!showList) return;
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
      return;
    }
    if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      setOpen(false);
      if (showList && active >= 0 && suggestions[active]) {
        go(suggestions[active].to);
        return;
      }
      const trimmed = value.trim();
      if (!trimmed) return;
      const target = resolveTarget(parse(trimmed, chronicleIndex));
      if (target) {
        go(target);
      } else {
        onSubmitFallback?.(trimmed);
      }
    }
  };

  const clear = () => {
    onChange('');
    setOpen(false);
    inputRef.current?.focus();
  };

  const isLg = size === 'lg';

  return (
    <div className={cn('relative', className)}>
      <div
        className={cn(
          'flex items-center gap-2 rounded-2xl border border-line-strong bg-card shadow-[0_2px_0_rgb(31_27_22/0.04)] transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30',
          isLg ? 'h-14 px-4' : 'h-9 px-3',
        )}
      >
        <svg
          viewBox="0 0 20 20"
          aria-hidden="true"
          className={cn('shrink-0 text-ink-muted', isLg ? 'size-5' : 'size-4')}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <circle cx="9" cy="9" r="5.5" />
          <path d="M13.5 13.5 17 17" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${listId}-opt-${active}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          spellCheck={false}
          autoFocus={autoFocus}
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (value.trim() !== '') setOpen(true);
          }}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKeyDown}
          className={cn(
            'w-full min-w-0 bg-transparent text-ink outline-none placeholder:text-ink-muted',
            isLg ? 'text-base sm:text-lg' : 'text-sm',
          )}
        />
        {value !== '' && (
          <button
            type="button"
            aria-label="清空输入"
            onMouseDown={(e) => e.preventDefault()}
            onClick={clear}
            className="shrink-0 rounded-full px-1.5 text-ink-muted transition-colors hover:text-ring"
          >
            <span aria-hidden="true" className={isLg ? 'text-lg' : 'text-base'}>
              ×
            </span>
          </button>
        )}
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className={cn(
            'absolute inset-x-0 z-30 mt-2 overflow-hidden rounded-xl border border-line bg-card py-1 shadow-lg shadow-ink/10',
            isLg ? 'text-[15px]' : 'text-sm',
          )}
        >
          {suggestions.map((s, i) => (
            <li
              key={s.key}
              id={`${listId}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                go(s.to);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                'flex cursor-pointer items-baseline justify-between gap-3 px-4 py-2 transition-colors',
                i === active ? 'bg-ring-soft' : 'hover:bg-paper-deep',
              )}
            >
              <span className="shrink-0 font-serif text-base text-ink">{s.label}</span>
              <span className="truncate text-right text-xs text-ink-muted">{s.hint}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
