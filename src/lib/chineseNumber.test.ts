import { describe, expect, it } from 'vitest';
import { parseChineseNumber, toChineseNumber } from './chineseNumber.ts';

describe('parseChineseNumber', () => {
  it('解析一位/两位中文数字', () => {
    expect(parseChineseNumber('一')).toBe(1);
    expect(parseChineseNumber('五')).toBe(5);
    expect(parseChineseNumber('九')).toBe(9);
    expect(parseChineseNumber('十')).toBe(10);
    expect(parseChineseNumber('十一')).toBe(11);
    expect(parseChineseNumber('十五')).toBe(15);
    expect(parseChineseNumber('二十')).toBe(20);
    expect(parseChineseNumber('二十五年'.slice(0, 3))).toBe(25);
    expect(parseChineseNumber('四十八')).toBe(48);
    expect(parseChineseNumber('六十')).toBe(60);
    expect(parseChineseNumber('六十一')).toBe(61);
    expect(parseChineseNumber('九十九')).toBe(99);
  });

  it('解析阿拉伯数字串（1—99）', () => {
    expect(parseChineseNumber('5')).toBe(5);
    expect(parseChineseNumber('17')).toBe(17);
    expect(parseChineseNumber('99')).toBe(99);
  });

  it('非法输入返回 null', () => {
    expect(parseChineseNumber('零')).toBeNull();
    expect(parseChineseNumber('〇')).toBeNull();
    expect(parseChineseNumber('二十零')).toBeNull();
    expect(parseChineseNumber('0')).toBeNull();
    expect(parseChineseNumber('100')).toBeNull();
    expect(parseChineseNumber('十十')).toBeNull();
    expect(parseChineseNumber('两')).toBeNull();
    expect(parseChineseNumber('')).toBeNull();
    expect(parseChineseNumber('abc')).toBeNull();
  });
});

describe('toChineseNumber', () => {
  it('1—99 输出规范中文数字', () => {
    expect(toChineseNumber(1)).toBe('一');
    expect(toChineseNumber(9)).toBe('九');
    expect(toChineseNumber(10)).toBe('十');
    expect(toChineseNumber(11)).toBe('十一');
    expect(toChineseNumber(20)).toBe('二十');
    expect(toChineseNumber(21)).toBe('二十一');
    expect(toChineseNumber(48)).toBe('四十八');
    expect(toChineseNumber(61)).toBe('六十一');
    expect(toChineseNumber(99)).toBe('九十九');
  });

  it('越界返回 null', () => {
    expect(toChineseNumber(0)).toBeNull();
    expect(toChineseNumber(100)).toBeNull();
    expect(toChineseNumber(1.5)).toBeNull();
  });

  it('1—99 往返一致', () => {
    for (let n = 1; n <= 99; n++) {
      const cn = toChineseNumber(n)!;
      expect(parseChineseNumber(cn)).toBe(n);
    }
  });
});
