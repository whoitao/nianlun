import { describe, expect, it } from 'vitest';
import { chronicleIndex as index } from '../data/index.ts';
import { buildIndex } from './index.ts';
import { normalize, parse, withinOneEdit } from './parse.ts';
import type { Era } from './types.ts';

describe('normalize', () => {
  it('全角转半角并去空白', () => {
    expect(normalize(' １６３２ 年 ')).toBe('1632年');
    expect(normalize('崇祯\u3000五年')).toBe('崇祯五年');
    expect(normalize('－２２１')).toBe('-221');
  });
});

describe('withinOneEdit', () => {
  it('同长度一字之差', () => {
    expect(withinOneEdit('崇真', '崇祯')).toBe(true);
    expect(withinOneEdit('崇祯', '崇祯')).toBe(true);
  });
  it('差异超过一处或长度差超过一', () => {
    expect(withinOneEdit('崇真', '康熙')).toBe(false);
    expect(withinOneEdit('崇真真', '崇祯')).toBe(false);
  });
});

describe('parse 基础分型', () => {
  it('公元年（含各种写法）', () => {
    expect(parse('1632', index)).toEqual({ type: 'ad-year', year: 1632 });
    expect(parse('１６３２年', index)).toEqual({ type: 'ad-year', year: 1632 });
    expect(parse('公元 1632 年', index)).toEqual({ type: 'ad-year', year: 1632 });
    expect(parse('前221', index)).toEqual({ type: 'ad-year', year: -221 });
    expect(parse('公元前221年', index)).toEqual({ type: 'ad-year', year: -221 });
    expect(parse('-221', index)).toEqual({ type: 'ad-year', year: -221 });
    expect(parse('BC 221', index)).toEqual({ type: 'ad-year', year: -221 });
    expect(parse('2025', index)).toEqual({ type: 'ad-year', year: 2025 });
  });

  it('非法公元年', () => {
    expect(parse('0', index)).toEqual({ type: 'invalid' });
    expect(parse('0000', index)).toEqual({ type: 'invalid' });
  });

  it('年号 + 年次（中文 / 阿拉伯 / 繁体别名 / 元年）', () => {
    expect(parse('崇祯五年', index)).toEqual({ type: 'era-year', eraId: 'chongzhen', n: 5, year: 1632 });
    expect(parse('崇祯 5 年', index)).toEqual({ type: 'era-year', eraId: 'chongzhen', n: 5, year: 1632 });
    expect(parse('崇禎五年', index)).toEqual({ type: 'era-year', eraId: 'chongzhen', n: 5, year: 1632 });
    expect(parse('崇祯元年', index)).toEqual({ type: 'era-year', eraId: 'chongzhen', n: 1, year: 1628 });
    expect(parse('建武中元二年', index)).toEqual({ type: 'era-year', eraId: 'jianwu-zhongyuan', n: 2, year: 57 });
    expect(parse('秦始皇二十六年', index)).toEqual({ type: 'era-year', eraId: 'qin-shihuang', n: 26, year: -221 });
    expect(parse('民国二十年', index)).toEqual({ type: 'era-year', eraId: 'minguo', n: 20, year: 1931 });
  });

  it('仅年号名 → 年号详情', () => {
    expect(parse('崇祯', index)).toEqual({ type: 'era', eraId: 'chongzhen' });
    expect(parse('康熙', index)).toEqual({ type: 'era', eraId: 'kangxi' });
    expect(parse('崇禎', index)).toEqual({ type: 'era', eraId: 'chongzhen' });
  });

  it('干支查询（带不带「年」均可）', () => {
    const res = parse('壬申年', index);
    expect(res.type).toBe('ganzhi');
    if (res.type === 'ganzhi') {
      expect(res.ganzhi).toBe('壬申');
      expect(res.years).toContain(1632);
      expect(res.years).not.toContain(1633);
    }
    expect(parse('甲子', index).type).toBe('ganzhi');
  });

  it('年次越界给出 min/max', () => {
    expect(parse('崇祯二十年', index)).toEqual({ type: 'out-of-range', eraId: 'chongzhen', n: 20, min: 1, max: 17 });
    expect(parse('秦始皇元年', index)).toEqual({ type: 'out-of-range', eraId: 'qin-shihuang', n: 1, min: 26, max: 37 });
    expect(parse('民国三十九年', index)).toEqual({ type: 'out-of-range', eraId: 'minguo', n: 39, min: 1, max: 38 });
    // 垂拱（唐，685—688）仅 4 年
    expect(parse('垂拱五年', index)).toEqual({ type: 'out-of-range', eraId: 'chuigong', n: 5, min: 1, max: 4 });
  });

  it('错别字给 fuzzy 建议（同长度一字之差）', () => {
    const res = parse('崇真五年', index);
    expect(res.type).toBe('fuzzy');
    if (res.type === 'fuzzy') {
      expect(res.input).toBe('崇真');
      expect(res.n).toBe(5);
      const ids = res.candidates.map((c) => c.eraId);
      expect(ids).toContain('chongzhen');
      expect(ids).toContain('chongde');
    }
    const alone = parse('崇真', index);
    expect(alone.type).toBe('fuzzy');
    if (alone.type === 'fuzzy') {
      expect(alone.input).toBe('崇真');
      expect(alone.n).toBeNull();
    }
  });

  it('非法输入', () => {
    expect(parse('', index)).toEqual({ type: 'invalid' });
    expect(parse('崇祯零年', index)).toEqual({ type: 'invalid' });
    expect(parse('崇祯前三年', index)).toEqual({ type: 'invalid' });
    expect(parse('甲丑年', index)).toEqual({ type: 'invalid' });
    expect(parse('abc', index)).toEqual({ type: 'invalid' });
    expect(parse('崇祯五年了', index)).toEqual({ type: 'invalid' });
  });
});

describe('parse 重名年号消歧（合成数据，独立验证多候选逻辑）', () => {
  const synthIndex = buildIndex({
    meta: { dataVersion: 't', title: 't', range: { startYear: -221, endYear: 1949 }, coveredRanges: [{ startYear: -221, endYear: 220 }], sources: ['t'], allowedAmbiguousNames: ['建元'] },
    dynasties: [],
    regimes: [],
    rulers: [],
    eras: [
      index.eraById.get('jianyuan')!,
      { id: 'jianyuan-qianqin', name: '建元', kind: 'era', regimeId: 'qianqin', rulerId: 'fujian', firstYear: 365, lastYear: 385, source: 'test' } as Era,
    ],
  });

  it('年号 + 年次 → 候选列表', () => {
    const res = parse('建元五年', synthIndex);
    expect(res).toEqual({
      type: 'ambiguous',
      name: '建元',
      n: 5,
      candidates: [
        { eraId: 'jianyuan', year: -136 },
        { eraId: 'jianyuan-qianqin', year: 369 },
      ],
    });
  });

  it('仅重名 → 候选列表（n 为 null）', () => {
    const res = parse('建元', synthIndex);
    expect(res.type).toBe('ambiguous');
    if (res.type === 'ambiguous') {
      expect(res.candidates.map((c) => c.eraId)).toEqual(['jianyuan', 'jianyuan-qianqin']);
      expect(res.candidates.every((c) => c.year === null)).toBe(true);
    }
  });

  it('候选中年次越界者为 null', () => {
    // 前秦建元仅 21 年，问二十五：汉武帝建元也是 6 年 → 均越界
    const res = parse('建元二十五年', synthIndex);
    expect(res.type).toBe('ambiguous');
    if (res.type === 'ambiguous') {
      expect(res.candidates.every((c) => c.year === null)).toBe(true);
    }
  });
});
