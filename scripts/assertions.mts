/**
 * 断言表执行器：对 fixtures/assertions.json 逐条用 src/lib/parse 解析并与期望比对。
 * 被 scripts/validate-data.mts 与 Vitest（src/lib/assertions.test.ts）共用。
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildIndex } from '../src/lib/index.ts';
import { erasAtYear, ganzhiOf } from '../src/lib/convert.ts';
import { parse } from '../src/lib/parse.ts';
import type { Dataset } from '../src/lib/types.ts';

export interface Assertion {
  id: string;
  query: string;
  expect: Record<string, unknown> & { type: string };
}

export type { Dataset };

export function loadAssertions(root: string): Assertion[] {
  const file = path.join(root, 'fixtures', 'assertions.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Assertion[];
}

function compareExpect(dataset: Dataset, index: ReturnType<typeof buildIndex>, input: string, exp: Assertion['expect']): string | null {
  const res = parse(input, index);
  switch (exp.type) {
    case 'ad-year': {
      if (res.type !== 'ad-year') return `expected ad-year, got ${res.type}`;
      if (res.year !== exp.year) return `year expected ${exp.year}, got ${res.year}`;
      const { ganzhi, zodiac } = ganzhiOf(res.year);
      if (ganzhi !== exp.ganzhi) return `ganzhi expected ${exp.ganzhi}, got ${ganzhi}`;
      if (zodiac !== exp.zodiac) return `zodiac expected ${exp.zodiac}, got ${zodiac}`;
      const actual = erasAtYear(dataset.eras, res.year)
        .map(({ era, n }) => `${era.id}:${n}`)
        .sort();
      const expected = (exp.eras as { eraId: string; n: number }[])
        .map((e) => `${e.eraId}:${e.n}`)
        .sort();
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        return `eras expected [${expected.join(', ')}], got [${actual.join(', ')}]`;
      }
      return null;
    }
    case 'era-year': {
      if (res.type !== 'era-year') return `expected era-year, got ${res.type} (${JSON.stringify(res)})`;
      if (res.eraId !== exp.eraId) return `eraId expected ${exp.eraId}, got ${res.eraId}`;
      if (res.n !== exp.n) return `n expected ${exp.n}, got ${res.n}`;
      if (res.year !== exp.year) return `year expected ${exp.year}, got ${res.year}`;
      return null;
    }
    case 'ambiguous': {
      if (res.type !== 'ambiguous') return `expected ambiguous, got ${res.type} (${JSON.stringify(res)})`;
      if (exp.name !== undefined && res.name !== exp.name) return `name expected ${exp.name}, got ${res.name}`;
      if (exp.n !== undefined && res.n !== exp.n) return `n expected ${exp.n}, got ${res.n}`;
      if (exp.candidates !== undefined) {
        const actual = res.candidates.map((c) => `${c.eraId}:${c.year}`).sort();
        const expected = (exp.candidates as { eraId: string; year: number | null }[])
          .map((c) => `${c.eraId}:${c.year}`)
          .sort();
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
          return `candidates expected [${expected.join(', ')}], got [${actual.join(', ')}]`;
        }
      }
      for (const c of (exp.has as { eraId: string; year: number | null }[]) ?? []) {
        if (!res.candidates.some((r) => r.eraId === c.eraId && r.year === c.year)) {
          return `candidates missing ${c.eraId}:${c.year} (got [${res.candidates.map((r) => `${r.eraId}:${r.year}`).join(', ')}])`;
        }
      }
      return null;
    }
    case 'era': {
      if (res.type !== 'era') return `expected era, got ${res.type} (${JSON.stringify(res)})`;
      if (res.eraId !== exp.eraId) return `eraId expected ${exp.eraId}, got ${res.eraId}`;
      const era = dataset.eras.find((e) => e.id === res.eraId)!;
      if (era.firstYear !== exp.firstYear) return `firstYear expected ${exp.firstYear}, got ${era.firstYear}`;
      if (era.lastYear !== exp.lastYear) return `lastYear expected ${exp.lastYear}, got ${era.lastYear}`;
      const total = era.lastYear - era.firstYear + 1;
      if (total !== exp.totalYears) return `totalYears expected ${exp.totalYears}, got ${total}`;
      return null;
    }
    case 'out-of-range': {
      if (res.type !== 'out-of-range') return `expected out-of-range, got ${res.type} (${JSON.stringify(res)})`;
      if (res.eraId !== exp.eraId) return `eraId expected ${exp.eraId}, got ${res.eraId}`;
      if (res.min !== exp.min) return `min expected ${exp.min}, got ${res.min}`;
      if (res.max !== exp.max) return `max expected ${exp.max}, got ${res.max}`;
      return null;
    }
    case 'ganzhi': {
      if (res.type !== 'ganzhi') return `expected ganzhi, got ${res.type} (${JSON.stringify(res)})`;
      if (res.ganzhi !== exp.ganzhi) return `ganzhi expected ${exp.ganzhi}, got ${res.ganzhi}`;
      for (const y of (exp.containsYears as number[]) ?? []) {
        if (!res.years.includes(y)) return `years missing ${y}`;
      }
      for (const y of (exp.excludesYears as number[]) ?? []) {
        if (res.years.includes(y)) return `years should not include ${y}`;
      }
      return null;
    }
    case 'fuzzy': {
      if (res.type !== 'fuzzy') return `expected fuzzy, got ${res.type} (${JSON.stringify(res)})`;
      if (exp.n !== undefined && res.n !== exp.n) return `n expected ${exp.n}, got ${res.n}`;
      const ids = res.candidates.map((c) => c.eraId);
      for (const s of (exp.suggests as string[]) ?? []) {
        if (!ids.includes(s)) return `suggests missing ${s} (got [${ids.join(', ')}])`;
      }
      return null;
    }
    case 'invalid':
      return res.type === 'invalid' ? null : `expected invalid, got ${res.type} (${JSON.stringify(res)})`;
    default:
      return `unknown expect type: ${exp.type}`;
  }
}

export function runAssertions(
  dataset: Dataset,
  assertions: Assertion[],
): { total: number; passed: number; failures: string[] } {
  const index = buildIndex(dataset);
  const failures: string[] = [];
  for (const a of assertions) {
    const err = compareExpect(dataset, index, a.query, a.expect);
    if (err) failures.push(`[${a.id}] "${a.query}" → ${err}`);
  }
  return { total: assertions.length, passed: assertions.length - failures.length, failures };
}
