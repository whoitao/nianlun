import { Link, useRouteError } from 'react-router';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { RingMark } from './ui.tsx';

export function RouteError() {
  const error = useRouteError();
  usePageMeta({ title: '页面出错了', description: '页面渲染出现异常，请刷新重试或回到首页重新搜索。' });
  const detail = error instanceof Error ? error.message : null;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <Link
        to="/"
        className="flex items-center gap-2 font-serif text-xl tracking-[0.18em] text-ring-deep"
        aria-label="年轮 首页"
      >
        <RingMark className="size-6" />
        年轮
      </Link>
      <h1 className="mt-6 font-serif text-2xl text-ink">页面出错了</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
        页面渲染时出现了一点异常。可以刷新重试，或回到首页重新搜索。
      </p>
      {detail && import.meta.env.DEV && (
        <pre className="mt-3 max-w-full overflow-auto rounded-lg border border-line bg-card px-3 py-2 text-left text-xs text-ink-muted">
          {detail}
        </pre>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-ring px-3 py-1.5 text-paper transition-colors hover:bg-ring-deep"
        >
          刷新页面
        </button>
        <Link
          to="/"
          className="rounded-lg border border-line px-3 py-1.5 text-ink transition-colors hover:border-ring hover:text-ring-deep"
        >
          回到首页
        </Link>
      </div>
    </div>
  );
}
