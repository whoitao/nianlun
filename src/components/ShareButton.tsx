import { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn.ts';

type Status = 'idle' | 'copied' | 'failed';

const LABEL: Record<Status, string> = {
  idle: '分享本页',
  copied: '已复制链接',
  failed: '复制失败',
};

/** 分享当前页面：优先调用系统分享（Web Share），否则复制地址到剪贴板。 */
export function ShareButton({ className }: { className?: string }) {
  const [status, setStatus] = useState<Status>('idle');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleShare = async () => {
    const url = window.location.href;
    setStatus('idle');
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setStatus('idle'), 2000);
    } catch {
      setStatus('failed');
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-live="polite"
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-ring hover:text-ring-deep',
        status === 'failed' && 'border-rebel/40 text-rebel',
        className,
      )}
    >
      {status === 'copied' ? (
        <span aria-hidden="true">✓</span>
      ) : (
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 9.5 9.5 6.5" />
          <path d="M7.8 11.2 6 13a2.4 2.4 0 0 1-3.4-3.4l1.8-1.8" />
          <path d="M8.2 4.8 10 3a2.4 2.4 0 0 1 3.4 3.4l-1.8 1.8" />
        </svg>
      )}
      {LABEL[status]}
    </button>
  );
}
