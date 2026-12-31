/**
 * 数据校验脚本：schema / 引用完整性 / 区间与重叠 / 别名唯一性 / 覆盖报告 / 断言表 / 统计。
 * 用法：npm run validate:data（校验失败退出码 1）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { loadAssertions, runAssertions, type Assertion } from './assertions.mts';
import type { EraKind } from '../src/lib/types.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');

const readJson = (file: string): unknown => JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));

const year = z
  .number()
  .int()
  .refine((v) => v !== 0, { message: '年份不能为 0（无公元0年，公元前用负数）' });

const MetaSchema = z.object({
  dataVersion: z.string().min(1),
  title: z.string().min(1),
  range: z.object({ startYear: year, endYear: year }),
  coveredRanges: z
    .array(z.object({ startYear: year, endYear: year, label: z.string().optional() }))
    .min(1),
  sources: z.array(z.string().min(1)).min(1),
  allowedAmbiguousNames: z.array(z.string()).default([]),
  yearNote: z.string().optional(),
});

const DynastySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  fullName: z.string().min(1),
  period: z.string().min(1),
  startYear: year,
  endYear: year,
  order: z.number().int(),
  note: z.string().optional(),
});

const LegitimacySchema = z.enum(['main', 'regime', 'rebel']);

const RegimeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  dynastyId: z.string().min(1),
  startYear: year,
  endYear: year,
  legitimacy: LegitimacySchema,
  note: z.string().optional(),
});

const RulerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  personalName: z.string().min(1).optional(),
  regimeId: z.string().min(1),
  reignStart: year,
  reignEnd: year,
  note: z.string().optional(),
});

const EraSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(['era', 'ruler', 'republic']),
  aliases: z.array(z.string().min(1)).optional(),
  regimeId: z.string().min(1),
  rulerId: z.string().min(1).optional(),
  firstYear: year,
  lastYear: year,
  countBaseYear: year.optional(),
  note: z.string().optional(),
  source: z.string().min(1),
});

type Meta = z.infer<typeof MetaSchema>;
type Dynasty = z.infer<typeof DynastySchema>;
type Regime = z.infer<typeof RegimeSchema>;
type Ruler = z.infer<typeof RulerSchema>;
type Era = z.infer<typeof EraSchema>;

interface Dataset {
  meta: Meta;
  dynasties: Dynasty[];
  regimes: Regime[];
  rulers: Ruler[];
  eras: Era[];
}

const errors: string[] = [];
const warnings: string[] = [];
const err = (msg: string) => errors.push(msg);
const warn = (msg: string) => warnings.push(msg);

function parseTable<T>(schema: z.ZodType<T>, file: string, name: string): T[] {
  const raw = readJson(file);
  const result = z.array(schema).safeParse(raw);
  if (!result.success) {
    for (const issue of result.error.issues) {
      err(`[schema] ${name}: ${issue.path.join('.') || '(root)'} — ${issue.message}`);
    }
    return [];
  }
  return result.data;
}

const metaResult = MetaSchema.safeParse(readJson('meta.json'));
if (!metaResult.success) {
  for (const issue of metaResult.error.issues) {
    err(`[schema] meta: ${issue.path.join('.') || '(root)'} — ${issue.message}`);
  }
  console.error(errors.join('\n'));
  process.exit(1);
}

const dataset: Dataset = {
  meta: metaResult.data,
  dynasties: parseTable(DynastySchema, 'dynasties.json', 'dynasties'),
  regimes: parseTable(RegimeSchema, 'regimes.json', 'regimes'),
  rulers: parseTable(RulerSchema, 'rulers.json', 'rulers'),
  eras: parseTable(EraSchema, 'eras.json', 'eras'),
};

const { meta, dynasties, regimes, rulers, eras } = dataset;

// ---------- 唯一性 ----------
function checkUniqueIds(rows: { id: string }[], name: string) {
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) err(`[unique] ${name}: 重复 id "${row.id}"`);
    seen.add(row.id);
  }
}
checkUniqueIds(dynasties, 'dynasties');
checkUniqueIds(regimes, 'regimes');
checkUniqueIds(rulers, 'rulers');
checkUniqueIds(eras, 'eras');

// ---------- 引用完整性 ----------
const dynastyIds = new Set(dynasties.map((d) => d.id));
const regimeIds = new Set(regimes.map((r) => r.id));
const rulerIds = new Set(rulers.map((r) => r.id));

for (const r of regimes) {
  if (!dynastyIds.has(r.dynastyId)) err(`[ref] regime "${r.id}": dynastyId "${r.dynastyId}" 不存在`);
}
for (const r of rulers) {
  if (!regimeIds.has(r.regimeId)) err(`[ref] ruler "${r.id}": regimeId "${r.regimeId}" 不存在`);
}
for (const e of eras) {
  if (!regimeIds.has(e.regimeId)) err(`[ref] era "${e.id}": regimeId "${e.regimeId}" 不存在`);
  if (e.rulerId && !rulerIds.has(e.rulerId)) err(`[ref] era "${e.id}": rulerId "${e.rulerId}" 不存在`);
  if (e.kind === 'ruler' && e.countBaseYear === undefined) {
    err(`[rule] era "${e.id}": ruler 类型必须提供 countBaseYear`);
  }
  if (e.kind !== 'ruler' && e.countBaseYear !== undefined) {
    err(`[rule] era "${e.id}": 仅 ruler 类型允许 countBaseYear`);
  }
}

// ---------- 区间合法性 ----------
const nextChrono = (y: number): number => (y === -1 ? 1 : y + 1);

for (const d of dynasties) {
  if (d.startYear > d.endYear) err(`[range] dynasty "${d.id}": startYear > endYear`);
}
for (const r of regimes) {
  if (r.startYear > r.endYear) err(`[range] regime "${r.id}": startYear > endYear`);
}
for (const r of rulers) {
  if (r.reignStart > r.reignEnd) err(`[range] ruler "${r.id}": reignStart > reignEnd`);
}
for (const e of eras) {
  if (e.firstYear > e.lastYear) err(`[range] era "${e.id}": firstYear > lastYear`);
  if (e.countBaseYear !== undefined && e.countBaseYear > e.firstYear) {
    err(`[range] era "${e.id}": countBaseYear 不能晚于 firstYear`);
  }
}
for (const c of meta.coveredRanges) {
  if (c.startYear > c.endYear) err(`[range] meta.coveredRanges: ${c.startYear} > ${c.endYear}`);
}

// ---------- 同政权纪年重叠 / 断档 ----------
const erasByRegime = new Map<string, Era[]>();
for (const e of eras) {
  const list = erasByRegime.get(e.regimeId) ?? [];
  list.push(e);
  erasByRegime.set(e.regimeId, list);
}
for (const [regimeId, list] of erasByRegime) {
  const sorted = [...list].sort((a, b) => a.firstYear - b.firstYear || a.lastYear - b.lastYear || a.id.localeCompare(b.id));
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    if (cur.firstYear < prev.lastYear) {
      err(
        `[overlap] regime "${regimeId}": "${cur.id}"(${cur.firstYear}—${cur.lastYear}) 与 "${prev.id}"(${prev.firstYear}—${prev.lastYear}) 区间重叠（仅允许改元当年交界重叠）`,
      );
    } else if (cur.firstYear > nextChrono(prev.lastYear)) {
      warn(
        `[gap] regime "${regimeId}": "${prev.id}" 结束于 ${prev.lastYear}，下一年号 "${cur.id}" 起于 ${cur.firstYear}，中间无纪年`,
      );
    }
  }
}

// ---------- 别名唯一性 ----------
const allowedAmbiguous = new Set(meta.allowedAmbiguousNames);
const termToEras = new Map<string, string[]>();
const addTerm = (term: string, eraId: string) => {
  const list = termToEras.get(term) ?? [];
  if (!list.includes(eraId)) list.push(eraId);
  termToEras.set(term, list);
};
for (const e of eras) {
  addTerm(e.name, e.id);
  for (const a of e.aliases ?? []) addTerm(a, e.id);
}
for (const [term, ids] of termToEras) {
  if (ids.length > 1 && !allowedAmbiguous.has(term)) {
    err(`[alias] "${term}" 对应多个纪年 [${ids.join(', ')}]，如确属重名请登记到 meta.allowedAmbiguousNames`);
  }
}

// ---------- 覆盖报告 ----------
const coversYear = (e: Era, y: number) => y >= e.firstYear && y <= e.lastYear;
const uncovered: number[] = [];
for (const range of meta.coveredRanges) {
  for (let y = range.startYear; y <= range.endYear; y++) {
    if (y === 0) continue;
    if (!eras.some((e) => coversYear(e, y))) uncovered.push(y);
  }
}

// ---------- 断言表 ----------
const assertions: Assertion[] = loadAssertions(ROOT);
const assertionResult = runAssertions(dataset, assertions);
for (const f of assertionResult.failures) err(`[assertion] ${f}`);

// ---------- 输出 ----------
const byPeriod = new Map<string, number>();
for (const e of eras) {
  const regime = regimes.find((r) => r.id === e.regimeId);
  const dynasty = dynasties.find((d) => d.id === regime?.dynastyId);
  const period = dynasty?.period ?? '未知';
  byPeriod.set(period, (byPeriod.get(period) ?? 0) + 1);
}
const byKind = { era: 0, ruler: 0, republic: 0 } as Record<EraKind, number>;
for (const e of eras) byKind[e.kind]++;

const fmtYear = (y: number) => (y < 0 ? `前${-y}` : `${y}`);
const lines: string[] = [];
lines.push('== 年轮数据校验报告 ==');
lines.push(`数据版本: ${meta.dataVersion}`);
lines.push(`覆盖范围: ${meta.coveredRanges.map((c) => `${c.label ?? ''} ${fmtYear(c.startYear)}—${fmtYear(c.endYear)}`.trim()).join('；')}`);
lines.push(
  `条目数: dynasties=${dynasties.length} regimes=${regimes.length} rulers=${rulers.length} eras=${eras.length}（年号 ${byKind.era} / 帝王纪年 ${byKind.ruler} / 民国 ${byKind.republic}）`,
);
lines.push(`按时期分布: ${[...byPeriod.entries()].map(([p, n]) => `${p}=${n}`).join('，')}`);
lines.push(`别名索引: ${termToEras.size} 个检索词`);
lines.push(`覆盖检查: ${uncovered.length === 0 ? '无缺口' : `缺口 ${uncovered.length} 年 → ${uncovered.slice(0, 20).map(fmtYear).join(', ')}${uncovered.length > 20 ? ' …' : ''}`}`);
lines.push(`断言表: ${assertionResult.passed}/${assertionResult.total} 通过`);
if (warnings.length > 0) {
  lines.push(`警告 (${warnings.length}):`);
  for (const w of warnings) lines.push(`  - ${w}`);
}
if (errors.length > 0) {
  lines.push(`错误 (${errors.length}):`);
  for (const e of errors) lines.push(`  - ${e}`);
}
console.log(lines.join('\n'));

if (errors.length > 0) process.exit(1);
console.log('\n✔ 校验通过');
