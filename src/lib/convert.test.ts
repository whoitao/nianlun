import { describe, expect, it } from 'vitest';
import {
  adYearToEraYear,
  eraBase,
  eraYearRange,
  eraYearToAd,
  erasAtYear,
  ganzhiOf,
  ganzhiYearsInRanges,
  isValidGanzhi,
  mod,
  nextChrono,
} from './convert.ts';
import type { Era } from './types.ts';

const chongzhen: Era = {
  id: 'chongzhen', name: '崇祯', kind: 'era', regimeId: 'ming-main', rulerId: 'zhuyoujian',
  firstYear: 1628, lastYear: 1644, source: 'test',
};
const shihuang: Era = {
  id: 'qin-shihuang', name: '秦始皇', kind: 'ruler', regimeId: 'qin', rulerId: 'yingzheng',
  firstYear: -221, lastYear: -210, countBaseYear: -246, source: 'test',
};

describe('ganzhiOf / 干支生肖', () => {
  it('常见年份', () => {
    expect(ganzhiOf(1632)).toEqual({ ganzhi: '壬申', zodiac: '猴' });
    expect(ganzhiOf(1644)).toEqual({ ganzhi: '甲申', zodiac: '猴' });
    expect(ganzhiOf(1932)).toEqual({ ganzhi: '壬申', zodiac: '猴' });
    expect(ganzhiOf(4)).toEqual({ ganzhi: '甲子', zodiac: '鼠' });
    expect(ganzhiOf(1)).toEqual({ ganzhi: '辛酉', zodiac: '鸡' });
  });

  it('公元前按天文纪年消除 0 年', () => {
    expect(ganzhiOf(-221)).toEqual({ ganzhi: '庚辰', zodiac: '龙' });
    expect(ganzhiOf(-206)).toEqual({ ganzhi: '乙未', zodiac: '羊' });
    expect(ganzhiOf(-1)).toEqual({ ganzhi: '庚申', zodiac: '猴' });
  });

  it('60 年一循环（不跨公元前后的 0 年缺口）', () => {
    for (const y of [1632, 1644, 1911, 70, 12]) {
      expect(ganzhiOf(y)).toEqual(ganzhiOf(y + 60));
    }
    for (const y of [1632, 1644, 1911, 70]) {
      expect(ganzhiOf(y)).toEqual(ganzhiOf(y - 60));
    }
    for (const y of [-221, -206, -109]) {
      expect(ganzhiOf(y)).toEqual(ganzhiOf(y + 60));
      expect(ganzhiOf(y)).toEqual(ganzhiOf(y - 60));
    }
    // 跨公元前 1 年 → 公元 1 年之间没有 0 年：12 年往前 61 年才是同干支
    expect(ganzhiOf(12)).toEqual(ganzhiOf(-49));
  });
});

describe('isValidGanzhi / ganzhiYearsInRanges', () => {
  it('60 甲子合法性', () => {
    expect(isValidGanzhi('甲子')).toBe(true);
    expect(isValidGanzhi('壬申')).toBe(true);
    expect(isValidGanzhi('甲丑')).toBe(false);
    expect(isValidGanzhi('壬')).toBe(false);
  });

  it('查询覆盖区间内的干支年份，跳过 0 年', () => {
    const years = ganzhiYearsInRanges([{ startYear: -221, endYear: 220 }], '壬申');
    expect(years).toEqual([-169, -109, -49, 12, 72, 132, 192]);
  });
});

describe('nextChrono / mod', () => {
  it('前 1 年的下一年是公元 1 年', () => {
    expect(nextChrono(-1)).toBe(1);
    expect(nextChrono(-206)).toBe(-205);
    expect(nextChrono(1632)).toBe(1633);
  });
  it('mod 结果非负', () => {
    expect(mod(-3, 10)).toBe(7);
    expect(mod(-1, 12)).toBe(11);
  });
});

describe('纪年 ↔ 公元换算', () => {
  it('普通年号', () => {
    expect(eraBase(chongzhen)).toBe(1628);
    expect(eraYearRange(chongzhen)).toEqual({ min: 1, max: 17 });
    expect(eraYearToAd(chongzhen, 1)).toBe(1628);
    expect(eraYearToAd(chongzhen, 5)).toBe(1632);
    expect(eraYearToAd(chongzhen, 17)).toBe(1644);
    expect(eraYearToAd(chongzhen, 0)).toBeNull();
    expect(eraYearToAd(chongzhen, 18)).toBeNull();
    expect(adYearToEraYear(chongzhen, 1628)).toBe(1);
    expect(adYearToEraYear(chongzhen, 1632)).toBe(5);
    expect(adYearToEraYear(chongzhen, 1627)).toBeNull();
    expect(adYearToEraYear(chongzhen, 1645)).toBeNull();
  });

  it('秦始皇沿用秦王政计数基准', () => {
    expect(eraBase(shihuang)).toBe(-246);
    expect(eraYearRange(shihuang)).toEqual({ min: 26, max: 37 });
    expect(eraYearToAd(shihuang, 26)).toBe(-221);
    expect(eraYearToAd(shihuang, 37)).toBe(-210);
    expect(eraYearToAd(shihuang, 1)).toBeNull();
    expect(eraYearToAd(shihuang, 25)).toBeNull();
    expect(adYearToEraYear(shihuang, -221)).toBe(26);
    expect(adYearToEraYear(shihuang, -222)).toBeNull();
  });

  it('erasAtYear 兼容并列政权与改元交界年', () => {
    const lichun: Era = {
      id: 'licheng', name: '例', kind: 'era', regimeId: 'other',
      firstYear: 1632, lastYear: 1633, source: 'test',
    };
    const hits = erasAtYear([chongzhen, lichun], 1632);
    expect(hits.map((h) => `${h.era.id}:${h.n}`)).toEqual(['chongzhen:5', 'licheng:1']);
    // 边界：前一年、后一年都不命中
    expect(erasAtYear([chongzhen], 1627)).toEqual([]);
    expect(erasAtYear([chongzhen], 1645)).toEqual([]);
  });
});
