import { parseChineseNumber } from './chineseNumber.ts';
import { ganzhiYearsInRanges, isValidGanzhi } from './convert.ts';
import type { ChronicleIndex } from './index.ts';

const AD_RE = /^(?:公元)?(公元前|前|BC)?(-?\d+)(?:年)?$/i;
const GANZHI_RE = /^([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])年?$/;
const ERA_YEAR_RE = /^(.+?)([零〇一二三四五六七八九十0-9]+)年$/;
const YUAN_RE = /^(.+?)元年$/;
const ERA_ONLY_RE = /^[\u4e00-\u9fff]+$/;

export type Resolution =
  | { type: 'ad-year'; year: number }
  | { type: 'era-year'; eraId: string; n: number; year: number }
  | { type: 'era'; eraId: string }
  | { type: 'ganzhi'; ganzhi: string; years: number[] }
  | { type: 'ambiguous'; name: string; n: number | null; candidates: { eraId: string; year: number | null }[] }
  | { type: 'out-of-range'; eraId: string; n: number; min: number; max: number }
  | { type: 'fuzzy'; input: string; n: number | null; candidates: { eraId: string; eraName: string }[] }
  | { type: 'invalid' };

/** 归一化：全角 ASCII → 半角，去所有空白（含全角空格）。 */
export function normalize(raw: string): string {
  return raw
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\s\u3000]+/g, '');
}

/** 编辑距离 ≤ 1（用于错别字建议）。 */
export function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  const diff = a.length - b.length;
  if (Math.abs(diff) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    edits++;
    if (edits > 1) return false;
    if (a.length === b.length) {
      i++;
      j++;
    } else if (a.length > b.length) {
      i++;
    } else {
      j++;
    }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1;
}

/** 识别输入类型并解析为判别联合结果；纯函数，不依赖 React。 */
export function parse(input: string, index: ChronicleIndex): Resolution {
  const text = normalize(input);
  if (!text) return { type: 'invalid' };

  const ad = AD_RE.exec(text);
  if (ad) {
    const year = ad[1] ? -Math.abs(parseInt(ad[2], 10)) : parseInt(ad[2], 10);
    if (year === 0 || !Number.isSafeInteger(year) || Math.abs(year) > 9999) return { type: 'invalid' };
    return { type: 'ad-year', year };
  }

  const gz = GANZHI_RE.exec(text);
  if (gz) {
    if (!isValidGanzhi(gz[1])) return { type: 'invalid' };
    return { type: 'ganzhi', ganzhi: gz[1], years: ganzhiYearsInRanges(index.coveredRanges, gz[1]) };
  }

  let name: string | null = null;
  let n: number | null = null;

  const ey = ERA_YEAR_RE.exec(text);
  if (ey) {
    name = ey[1];
    n = parseChineseNumber(ey[2]);
    if (n === null) return { type: 'invalid' };
  } else {
    const yu = YUAN_RE.exec(text);
    if (yu) {
      name = yu[1];
      n = 1;
    }
  }

  if (name !== null && n !== null) {
    const ids = index.erasByAlias.get(name);
    if (ids && ids.length > 0) return resolveEraWithN(name, ids, n, index);
    const fuzzy = fuzzyCandidates(name, index);
    if (fuzzy.length > 0) return { type: 'fuzzy', input: name, n, candidates: fuzzy };
    return { type: 'invalid' };
  }

  if (ERA_ONLY_RE.test(text)) {
    const ids = index.erasByAlias.get(text);
    if (ids && ids.length === 1) return { type: 'era', eraId: ids[0] };
    if (ids && ids.length > 1) {
      return {
        type: 'ambiguous',
        name: text,
        n: null,
        candidates: ids.map((eraId: string) => ({ eraId, year: null })),
      };
    }
    const fuzzy = fuzzyCandidates(text, index);
    if (fuzzy.length > 0) return { type: 'fuzzy', input: text, n: null, candidates: fuzzy };
  }

  return { type: 'invalid' };
}

function resolveEraWithN(name: string, ids: string[], n: number, index: ChronicleIndex): Resolution {
  if (ids.length > 1) {
    return {
      type: 'ambiguous',
      name,
      n,
      candidates: ids.map((eraId: string) => ({ eraId, year: eraYearToAd(eraId, n, index) })),
    };
  }
  const era = index.eraById.get(ids[0])!;
  const base = era.countBaseYear ?? era.firstYear;
  const min = era.firstYear - base + 1;
  const max = era.lastYear - base + 1;
  if (n < min || n > max) return { type: 'out-of-range', eraId: era.id, n, min, max };
  return { type: 'era-year', eraId: era.id, n, year: base + n - 1 };
}

function eraYearToAd(eraId: string, n: number, index: ChronicleIndex): number | null {
  const era = index.eraById.get(eraId);
  if (!era) return null;
  const base = era.countBaseYear ?? era.firstYear;
  const min = era.firstYear - base + 1;
  const max = era.lastYear - base + 1;
  return n < min || n > max ? null : base + n - 1;
}

function fuzzyCandidates(name: string, index: ChronicleIndex): { eraId: string; eraName: string }[] {
  if (name.length < 2) return [];
  const found = new Map<string, string>();
  for (const era of index.eras) {
    const terms = [era.name, ...(era.aliases ?? [])];
    // 仅对同长度的一字之差给建议，避免「崇祯前三年」这类非法写法被误判为错别字
    if (terms.some((term) => term.length === name.length && name.length >= 2 && withinOneEdit(name, normalize(term)))) {
      found.set(era.id, era.name);
    }
  }
  return [...found.entries()]
    .slice(0, 5)
    .map(([eraId, eraName]) => ({ eraId, eraName }));
}
