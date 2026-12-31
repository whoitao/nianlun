import { describe, expect, it } from 'vitest';
import { formatAdYear, formatAdYearLong, formatEraYear, formatYearRange, formatYearShort } from './format.ts';

describe('formatAdYear', () => {
  it('公元前用负数并加「公元前」', () => {
    expect(formatAdYear(-221)).toBe('公元前221年');
    expect(formatAdYear(-1)).toBe('公元前1年');
  });
  it('公元 1—1000 年带「公元」', () => {
    expect(formatAdYear(1)).toBe('公元1年');
    expect(formatAdYear(86)).toBe('公元86年');
    expect(formatAdYear(1000)).toBe('公元1000年');
  });
  it('1000 年以后省略「公元」', () => {
    expect(formatAdYear(1001)).toBe('1001年');
    expect(formatAdYear(1632)).toBe('1632年');
    expect(formatAdYear(2025)).toBe('2025年');
  });
});

describe('formatEraYear', () => {
  it('元年特例', () => {
    expect(formatEraYear('崇祯', 1)).toBe('崇祯元年');
    expect(formatEraYear('康熙', 1)).toBe('康熙元年');
    expect(formatEraYear('民国', 1)).toBe('民国元年');
  });
  it('普通年次用中文数字', () => {
    expect(formatEraYear('崇祯', 5)).toBe('崇祯五年');
    expect(formatEraYear('康熙', 61)).toBe('康熙六十一年');
    expect(formatEraYear('万历', 48)).toBe('万历四十八年');
    expect(formatEraYear('乾隆', 60)).toBe('乾隆六十年');
  });
});

describe('formatAdYearLong / formatYearShort / formatYearRange', () => {
  it('长格式始终带公元', () => {
    expect(formatAdYearLong(-221)).toBe('公元前 221 年');
    expect(formatAdYearLong(1632)).toBe('公元 1632 年');
  });
  it('短年份', () => {
    expect(formatYearShort(-221)).toBe('前221');
    expect(formatYearShort(1632)).toBe('1632');
  });
  it('区间与单年', () => {
    expect(formatYearRange(-221, -206)).toBe('前221—前206');
    expect(formatYearRange(1628, 1644)).toBe('1628—1644');
    expect(formatYearRange(1644, 1644)).toBe('1644');
  });
});
