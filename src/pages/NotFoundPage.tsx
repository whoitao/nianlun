import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '../components/EmptyState.tsx';
import { usePageMeta } from '../hooks/usePageMeta.ts';

export function NotFoundPage({
  title = '页面没有找到',
  description = '链接可能写错了，或者该条目不在收录范围内。',
  children,
}: {
  title?: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  usePageMeta({ title, description: typeof description === 'string' ? description : undefined });
  return (
    <div className="space-y-6 py-6">
      <EmptyState title={title} description={description}>
        <div className="flex flex-wrap justify-center gap-2 text-sm">
          <Link
            to="/"
            className="rounded-lg bg-ring px-3 py-1.5 text-paper transition-colors hover:bg-ring-deep"
          >
            回到搜索
          </Link>
          <Link
            to="/browse"
            className="rounded-lg border border-line px-3 py-1.5 text-ink transition-colors hover:border-ring hover:text-ring-deep"
          >
            按朝代浏览
          </Link>
        </div>
      </EmptyState>
      {children}
    </div>
  );
}
