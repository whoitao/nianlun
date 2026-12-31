import type { ReactNode } from 'react';
import { Card } from '../components/ui.tsx';
import { dataset } from '../data/index.ts';
import { usePageMeta } from '../hooks/usePageMeta.ts';
import { formatYearRange } from '../lib/format.ts';

const KIND_COUNTS = {
  era: dataset.eras.filter((e) => e.kind === 'era').length,
  ruler: dataset.eras.filter((e) => e.kind === 'ruler').length,
  republic: dataset.eras.filter((e) => e.kind === 'republic').length,
};

export function AboutPage() {
  const { meta } = dataset;
  usePageMeta({
    title: '关于与数据说明',
    description: `年轮的数据范围、来源、换算口径与收录口径：覆盖公元前 ${-meta.range.startYear} 年—${meta.range.endYear} 年，共 ${dataset.dynasties.length} 个朝代 / 时期、${dataset.regimes.length} 个政权、${dataset.rulers.length} 位帝王、${dataset.eras.length} 条纪年。`,
  });

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 tabIndex={-1} className="font-serif text-2xl text-ink outline-none sm:text-3xl">
          关于与数据说明
        </h1>
        <p className="text-sm leading-relaxed text-ink-muted">
          年轮是一个纯前端的中国历史纪年 ↔ 公元纪年双向换算工具：输入公元年份查看当年各政权纪年，
          输入年号、帝王纪年、民国纪年或干支查看对应公元年份。所有计算在浏览器本地完成，无账号、无网络请求。
        </p>
      </header>

      <Section title="数据范围与规模">
        <ul className="space-y-1.5 text-sm leading-relaxed">
          <li>
            <span className="text-ink-muted">覆盖范围：</span>
            {formatYearRange(meta.range.startYear, meta.range.endYear)}（公元前 841 年共和元年 — 1949 年），
            期间每一年均有至少一条纪年覆盖。
          </li>
          <li>
            <span className="text-ink-muted">条目统计：</span>
            {dataset.dynasties.length} 个朝代 / 时期、{dataset.regimes.length} 个政权、
            {dataset.rulers.length} 位帝王、{dataset.eras.length} 条纪年（年号 {KIND_COUNTS.era}、
            帝王纪年 {KIND_COUNTS.ruler}、民国纪年 {KIND_COUNTS.republic}）。
          </li>
          <li>
            <span className="text-ink-muted">数据版本：</span>
            {meta.dataVersion}
          </li>
          <li>
            <span className="text-ink-muted">重名年号：</span>
            共登记 {meta.allowedAmbiguousNames.length} 个重名检索词（简繁各一份），输入重名年号时会列出候选（政权 + 公元年）供选择。
          </li>
        </ul>
      </Section>

      <Section title="数据来源">
        <ul className="list-inside list-disc space-y-1 text-sm leading-relaxed text-ink-muted">
          {meta.sources.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">
          仅使用事实性的年份对应关系；年中改元、并存政权等争议之处在各条目备注（note）中说明。
        </p>
      </Section>

      <Section title="换算口径">
        <ul className="list-inside list-disc space-y-1.5 text-sm leading-relaxed text-ink-muted">
          <li>公元纪年不使用 0 年：公元前 1 年的下一年为公元 1 年；公元前年份展示为「公元前 N 年」。</li>
          <li>
            年次 = 公元年 − 元年 + 1。帝王纪年可沿用更早的计数基准：如秦始皇沿用秦王政纪年，
            「秦始皇二十六年」= 公元前 221 年。
          </li>
          <li>只精确到年，不拆月日：改元当年可能并存新旧年号，分裂时期同一年的多个政权纪年并列展示。</li>
          <li>
            干支与生肖按天文纪年计算（year &lt; 0 时 +1 以消除无 0 年）：天干 =（天文年 − 4）mod 10，
            地支 =（天文年 − 4）mod 12。干支以正月初一 / 立春为界存在争议，此处按整年展示，仅作参考。
          </li>
        </ul>
      </Section>

      <Section title="收录口径">
        <ul className="list-inside list-disc space-y-1.5 text-sm leading-relaxed text-ink-muted">
          <li>
            <span className="text-ink">主体政权</span>：正统王朝 / 政权（如明、清、唐、宋）。
          </li>
          <li>
            <span className="text-ink">并存政权</span>：割据、并立或地方政权（如辽、金、西夏、南明、后金、吴周）。
          </li>
          <li>
            <span className="text-ink">民变 / 短命政权</span>：大顺、大西、太平天国、洪宪帝制等，结果中默认折叠。
          </li>
          <li>
            <span className="text-ink">先秦</span>：收周王室（共和元年—赧王五十九年，前 841—前 256）与秦国君（秦仲—庄襄王，
            前 844—前 247）纪年；秦仲元年早于主覆盖范围 3 年、秦王政纪年（前 246—前 222）归入秦，
            均可在对应年份查到。
          </li>
          <li>
            武周并入唐（618—907 连续，武则天年号列入唐）；大理、荆南（南平）、楚等无年号可录的政权只列政权条目；
            北元、西辽及沿用他朝年号的十国政权未单列年号。
          </li>
          <li>
            西秦 400—409、南凉 404—408、吴越 912—924 三处为史料中的年号断档（灭国、去年号或改用后梁 / 后唐年号），
            断档区间由同期其他政权覆盖。
          </li>
          <li>1949 年之后仅展示公元年份并标注「无年号纪年」；不收录外国年号（日本、朝鲜、越南等）。</li>
        </ul>
      </Section>

      <Section title="非目标">
        <ul className="list-inside list-disc space-y-1 text-sm leading-relaxed text-ink-muted">
          <li>不做月、日粒度换算（不涉及农历公历互转、闰月、节气分界）。</li>
          <li>界面仅简体中文；检索兼容繁体与常见异体写法。</li>
          <li>春秋战国诸侯国纪年（鲁、齐、晋、楚、燕、宋、卫等）未单独收录；西周共和（前 841）以前的周王纪年未收。</li>
        </ul>
      </Section>

      <Section title="纠错与反馈">
        <p className="text-sm leading-relaxed text-ink-muted">
          发现纪年、年份或断代有误，欢迎邮件反馈：
          <a
            href="mailto:whoitao@163.com"
            className="text-ring underline-offset-4 hover:underline"
          >
            whoitao@163.com
          </a>
          。请尽量注明条目名称、依据工具书页码，以便核对修订。
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card as="section" className="px-5 py-4">
      <h2 className="mb-2 font-serif text-xl text-ink">{title}</h2>
      {children}
    </Card>
  );
}
