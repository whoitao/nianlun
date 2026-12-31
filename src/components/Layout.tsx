import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { cn } from '../lib/cn.ts';
import { RingMark } from './ui.tsx';

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex min-h-9 items-center rounded-lg px-2.5 py-1 text-sm transition-colors sm:min-h-0',
    isActive ? 'bg-ring-soft text-ring-deep' : 'text-ink-muted hover:text-ring',
  );

export function Layout() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo?.(0, 0);
    const heading = document.querySelector<HTMLElement>('main h1');
    heading?.focus?.({ preventScroll: true });
  }, [pathname, search]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-3 px-4">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 font-serif text-xl tracking-[0.18em] text-ring-deep"
            aria-label="年轮 首页"
          >
            <RingMark className="size-6" />
            年轮
            <span className="hidden items-center gap-3 text-sm tracking-[0.2em] text-ink-muted md:flex">
              <span aria-hidden="true" className="h-4 w-px bg-line" />
              以时间之轴 · 见文明之流
            </span>
          </Link>
          <nav aria-label="主导航" className="ml-auto flex items-center gap-1">
            <NavLink to="/search" className={navClass}>
              搜索
            </NavLink>
            <NavLink to="/browse" className={navClass}>
              浏览
            </NavLink>
            <NavLink to="/ganzhi" className={navClass}>
              甲子
            </NavLink>
            <NavLink to="/about" className={navClass}>
              关于
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-12 pt-6">
        <Suspense
          fallback={<p className="py-16 text-center text-sm text-ink-muted">加载中…</p>}
        >
          <Outlet />
        </Suspense>
      </main>

      <footer className="border-t border-line/70 py-6">
        <div className="mx-auto max-w-[1200px] px-4 text-center text-xs leading-relaxed text-ink-muted">
          <p>年轮 · 中国历史纪年 ↔ 公元纪年</p>
        </div>
      </footer>
    </div>
  );
}
