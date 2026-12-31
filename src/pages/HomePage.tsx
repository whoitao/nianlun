import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ResolutionPanel } from '../components/ResolutionPanel.tsx';
import { SearchBox } from '../components/SearchBox.tsx';
import { Card } from '../components/ui.tsx';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { useSearch } from '../hooks/useSearch.ts';

const EXAMPLES = ['崇祯五年', '1632', '康熙元年', '民国二十年', '壬申年', '建元', '秦始皇二十六年', '前221', '共和元年'];

export function HomePage() {
  usePageMeta();
  const [params, setParams] = useSearchParams();
  const qParam = params.get('q') ?? '';
  const [query, setQuery] = useState(qParam);
  const { resolution } = useSearch(query);

  useEffect(() => {
    setQuery(qParam);
  }, [qParam]);

  const trimmed = query.trim();

  const handleFallback = (value: string) => {
    const next = new URLSearchParams(params);
    next.set('q', value);
    setParams(next, { replace: true });
  };

  return (
    <div>
      <section className="pb-6 pt-4 text-center">
        <h1
          tabIndex={-1}
          className="font-serif text-4xl tracking-[0.3em] text-ring-deep outline-none sm:text-5xl"
        >
          年轮
        </h1>
        <p className="mt-3 text-sm text-ink-muted sm:text-base">中国历史纪年 · 公元纪年 双向换算</p>
      </section>

      <SearchBox autoFocus value={query} onChange={setQuery} onSubmitFallback={handleFallback} />

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
        <span className="mr-0.5">示例：</span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => setQuery(ex)}
            className="rounded-full border border-line bg-card px-2.5 py-1 text-ink-muted transition-colors hover:border-ring hover:text-ring-deep"
          >
            {ex}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {trimmed ? (
          <ResolutionPanel resolution={resolution} query={trimmed} />
        ) : (
          <HomeHints />
        )}
      </div>
    </div>
  );
}

function HomeHints() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Card as="section" className="px-4 py-4">
          <h2 className="font-serif text-base text-ink">公元 → 历史纪年</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            输入 <span className="text-ring-deep">1632</span>、<span className="text-ring-deep">前841</span>，
            查看当年中国各政权并行的年号纪年、帝王与干支。
          </p>
        </Card>
        <Card as="section" className="px-4 py-4">
          <h2 className="font-serif text-base text-ink">历史纪年 → 公元</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            输入 <span className="text-ring-deep">崇祯五年</span>、
            <span className="text-ring-deep">康熙元年</span>、
            <span className="text-ring-deep">民国二十年</span>、<span className="text-ring-deep">壬申年</span>，
            得到对应公元年份。
          </p>
        </Card>
      </div>
      <p className="text-center text-xs text-ink-muted">
        覆盖公元前 841 年—1949 年主要政权纪年，支持繁体输入（如「崇禎五年」）。
        也可以 <Link to="/browse" className="text-ring underline-offset-2 hover:underline">按朝代浏览</Link>
        {' '}或查看 <Link to="/about" className="text-ring underline-offset-2 hover:underline">数据说明</Link>。
      </p>
    </div>
  );
}
