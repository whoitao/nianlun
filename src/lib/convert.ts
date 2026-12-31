import type { CoveredRange, Era } from './types.ts';

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/** 干支与生肖；公元前按天文纪年（year < 0 → year + 1）消除无 0 年。 */
export function ganzhiOf(year: number): { ganzhi: string; zodiac: string } {
  const astro = year < 0 ? year + 1 : year;
  const si = mod(astro - 4, 10);
  const bi = mod(astro - 4, 12);
  return { ganzhi: STEMS[si] + BRANCHES[bi], zodiac: ZODIAC[bi] };
}

/** 是否为合法干支组合（60 甲子内，阴阳同奇偶）。 */
export function isValidGanzhi(term: string): boolean {
  if (term.length !== 2) return false;
  const si = STEMS.indexOf(term[0]);
  const bi = BRANCHES.indexOf(term[1]);
  return si >= 0 && bi >= 0 && si % 2 === bi % 2;
}

/** 在给定覆盖区间内列出某干支对应的全部公元年（跳过 0 年）。 */
export function ganzhiYearsInRanges(ranges: CoveredRange[], ganzhi: string): number[] {
  const years: number[] = [];
  for (const range of ranges) {
    for (let y = range.startYear; y <= range.endYear; y++) {
      if (y === 0) continue;
      if (ganzhiOf(y).ganzhi === ganzhi) years.push(y);
    }
  }
  return years;
}

/** 无公元 0 年时的下一年：前 1 年的下一年是公元 1 年。 */
export function nextChrono(year: number): number {
  return year === -1 ? 1 : year + 1;
}

/** 纪年计数基准年：ruler 类型可沿用更早的基准（如秦始皇沿用秦王政）。 */
export function eraBase(era: Era): number {
  return era.countBaseYear ?? era.firstYear;
}

/** 合法年次区间 [min, max]。 */
export function eraYearRange(era: Era): { min: number; max: number } {
  const base = eraBase(era);
  return { min: era.firstYear - base + 1, max: era.lastYear - base + 1 };
}

/** 年次 → 公元年；越界返回 null。 */
export function eraYearToAd(era: Era, n: number): number | null {
  const { min, max } = eraYearRange(era);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return eraBase(era) + n - 1;
}

/** 公元年 → 该纪年的年次；不在有效区间返回 null。 */
export function adYearToEraYear(era: Era, year: number): number | null {
  if (year < era.firstYear || year > era.lastYear) return null;
  return year - eraBase(era) + 1;
}

/** 某公元年对应的全部纪年（并列政权、改元交界年均返回）。 */
export function erasAtYear(eras: Era[], year: number): { era: Era; n: number }[] {
  const result: { era: Era; n: number }[] = [];
  for (const era of eras) {
    const n = adYearToEraYear(era, year);
    if (n !== null) result.push({ era, n });
  }
  return result;
}
