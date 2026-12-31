import { describe, expect, it } from 'vitest';
import { chronicleIndex as index, dataset } from '../data/index.ts';
import {
  adjacentEras,
  erasOfRegime,
  erasOfRuler,
  groupByLegitimacy,
  isYearCovered,
  periodsOfDynasties,
  primaryAtYear,
  regimesOfDynasty,
  rulersOfRegime,
  stepYear,
  yearEntries,
} from './lookup.ts';

const brief = (list: ReturnType<typeof yearEntries>) =>
  list.map((e) => `${e.regime.name}:${e.era.name}:${e.n}`);

describe('yearEntries', () => {
  it('1632 年并列明与后金', () => {
    expect(brief(yearEntries(dataset, 1632))).toEqual(['明:崇祯:5', '后金:天聪:6']);
  });

  it('1644 年含民变政权并按主次排序', () => {
    const entries = yearEntries(dataset, 1644);
    expect(brief(entries)).toEqual([
      '明:崇祯:17',
      '清:顺治:1',
      '大顺:永昌:1',
      '大西:大顺:1',
    ]);
    const groups = groupByLegitimacy(entries);
    expect(groups.map((g) => g.legitimacy)).toEqual(['main', 'rebel']);
    expect(groups[1]!.entries.map((e) => e.regime.name)).toEqual(['大顺', '大西']);
  });

  it('208 年为东汉建安十三年', () => {
    expect(brief(yearEntries(dataset, 208))).toEqual(['东汉:建安:13']);
  });

  it('1949 年为民国三十八年', () => {
    expect(brief(yearEntries(dataset, 1949))).toEqual(['中华民国:民国:38']);
  });

  it('覆盖范围外无条目', () => {
    expect(yearEntries(dataset, 1950)).toEqual([]);
    expect(yearEntries(dataset, -845)).toEqual([]);
  });

  it('共和元年并列周共和与秦仲四年', () => {
    expect(brief(yearEntries(dataset, -841))).toEqual(['周:共和:1', '秦国:秦仲:4']);
    expect(isYearCovered(index, -841)).toBe(true);
    expect(isYearCovered(index, -842)).toBe(false);
    expect(isYearCovered(index, 1949)).toBe(true);
    expect(isYearCovered(index, 1950)).toBe(false);
  });

  it('周秦并存：前 256 年赧王五十九年与秦昭襄王五十一年', () => {
    expect(brief(yearEntries(dataset, -256))).toEqual(['周:周赧王:59', '秦国:秦昭襄王:51']);
  });

  it('主覆盖范围前仍可查到秦仲与秦王政纪年', () => {
    expect(brief(yearEntries(dataset, -844))).toEqual(['秦国:秦仲:1']);
    expect(isYearCovered(index, -844)).toBe(false);
    expect(brief(yearEntries(dataset, -222))).toEqual(['秦:秦王政:25']);
  });
});

describe('primaryAtYear', () => {
  it('取主次排序后的第一条', () => {
    expect(primaryAtYear(dataset, 1632)?.era.id).toBe('chongzhen');
    expect(primaryAtYear(dataset, 1644)?.era.id).toBe('chongzhen');
    expect(primaryAtYear(dataset, 1950)).toBeNull();
  });
});

describe('adjacentEras', () => {
  it('崇祯的上一纪年为天启，同政权内无下一纪年', () => {
    const chongzhen = index.eraById.get('chongzhen')!;
    const { prev, next } = adjacentEras(dataset, chongzhen);
    expect(prev?.id).toBe('tianqi');
    expect(next).toBeNull();
  });

  it('首条年号无上一纪年', () => {
    const eras = erasOfRegime(dataset, 'ming-main');
    expect(eras[0]!.id).toBe('hongwu');
    expect(adjacentEras(dataset, eras[0]!).prev).toBeNull();
    expect(eras).toHaveLength(17);
  });
});

describe('stepYear', () => {
  it('跳过公元 0 年', () => {
    expect(stepYear(index, -1, 1)).toBe(1);
    expect(stepYear(index, 1, -1)).toBe(-1);
  });

  it('限定在覆盖范围内', () => {
    expect(stepYear(index, -841, -1)).toBeNull();
    expect(stepYear(index, -841, 1)).toBe(-840);
    expect(stepYear(index, 1949, 1)).toBeNull();
    expect(stepYear(index, 1949, -1)).toBe(1948);
  });
});

describe('periodsOfDynasties / regimesOfDynasty', () => {
  it('按时期分组并保持顺序', () => {
    expect(periodsOfDynasties(dataset).map((p) => `${p.period}:${p.dynasties.length}`)).toEqual([
      '先秦:2',
      '秦汉:3',
      '三国两晋南北朝:5',
      '隋唐五代:3',
      '宋辽金西夏:5',
      '元:1',
      '明清:6',
      '民国:1',
    ]);
  });

  it('明代政权含明与南明', () => {
    const regimes = regimesOfDynasty(dataset, 'ming');
    const ids = regimes.map((r) => r.id);
    expect(ids).toContain('ming-main');
    expect(ids).toContain('nanming');
    expect(ids.indexOf('ming-main')).toBeLessThan(ids.indexOf('nanming'));
  });
});

describe('erasOfRegime / rulersOfRegime / erasOfRuler', () => {
  it('明有 17 条纪年、16 位帝王', () => {
    expect(erasOfRegime(dataset, 'ming-main')).toHaveLength(17);
    expect(rulersOfRegime(dataset, 'ming-main')).toHaveLength(16);
  });

  it('永乐纪年归属朱棣', () => {
    const yongle = index.eraById.get('yongle')!;
    const list = erasOfRuler(dataset, yongle.rulerId!);
    expect(list.map((e) => e.id)).toContain('yongle');
  });

  it('纪年按起始年升序', () => {
    const years = erasOfRegime(dataset, 'tang').map((e) => e.firstYear);
    expect(years).toEqual([...years].sort((a, b) => a - b));
  });
});
