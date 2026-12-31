import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '../lib/cn.ts';
import type { EraKind, Legitimacy } from '../lib/types.ts';

export function RingMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-6', className)} fill="none">
      <circle cx="16" cy="16" r="13.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="16" cy="16" r="8.5" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
      <circle cx="16" cy="16" r="3.5" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
    </svg>
  );
}

const KIND_LABEL: Record<EraKind, string> = {
  era: '年号',
  ruler: '帝王纪年',
  republic: '民国纪年',
};

export function KindBadge({ kind, className }: { kind: EraKind; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-line bg-card px-2 py-0.5 text-xs leading-none text-ink-muted',
        className,
      )}
    >
      {KIND_LABEL[kind]}
    </span>
  );
}

const LEGITIMACY_STYLE: Record<Legitimacy, string> = {
  main: 'bg-ring-soft text-ring-deep',
  regime: 'bg-paper-deep text-ink-muted',
  rebel: 'bg-rebel-soft text-rebel',
};

export function LegitimacyBadge({
  legitimacy,
  className,
}: {
  legitimacy: Legitimacy;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs leading-none',
        LEGITIMACY_STYLE[legitimacy],
        className,
      )}
    >
      {legitimacy === 'main' ? '主体' : legitimacy === 'regime' ? '并存' : '民变'}
    </span>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-sm text-ink-muted transition-colors hover:text-ring"
    >
      <span aria-hidden="true">←</span>
      {children}
    </Link>
  );
}

export function Card({
  children,
  className,
  as: As = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article' | 'li';
}) {
  return (
    <As className={cn('rounded-card border border-line bg-card shadow-[0_1px_0_rgb(31_27_22/0.04),0_10px_24px_-12px_rgb(31_27_22/0.16)]', className)}>
      {children}
    </As>
  );
}

export function ToggleButton({
  expanded,
  onClick,
  children,
  className,
}: {
  expanded: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ring',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn('inline-block transition-transform', expanded ? 'rotate-90' : '')}
      >
        ▸
      </span>
      {children}
    </button>
  );
}
