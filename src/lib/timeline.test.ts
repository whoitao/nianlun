import { describe, expect, it } from 'vitest';
import { chronicleIndex as index, dataset } from '../data/index.ts';
import { primaryAtYear } from './lookup.ts';
import {
  ZOOM_SPANS,
  buildSegments,
  chronoAtOffset,
  chronoToYear,
  clampYear,
  parseTimelineYear,
  pxPerYear,
  resolveJumpInput,
  segmentAtYear,
  segmentChronoBounds,
  segmentsInView,
  tickStep,
  ticksInView,
  timelineRange,
  viewStartChrono,
  offsetOfChrono,
  yearAtChrono,
  yearToChrono,
} from './timeline.ts';

const range = timelineRange(dataset);
const segments = buildSegments(dataset, range);

describe('序数映射（无公元 0 年）', () => {
  it('前 1 年与公元 1 年相邻', () => {
    expect(yearToChrono(-1)).toBe(-1);
    expect(yearToChrono(1)).toBe(0);
    expect(chronoToYear(-1)).toBe(-1);
    expect(chronoToYear(0)).toBe(1);
    expect(yearToChrono(1) - yearToChrono(-1)).toBe(1);
  });

  it('全范围往返一致', () => {
    for (let year = range.startYear; year <= range.endYear; year++) {
      if (year === 0) continue;
      expect(chronoToYear(yearToChrono(year))).toBe(year);
    }
  });

  it('yearAtChrono 取整、钳制且永不落在 0 年', () => {
    expect(yearAtChrono(-0.4, range)).toBe(1);
    expect(yearAtChrono(-0.6, range)).toBe(-1);
    expect(yearAtChrono(0, range)).toBe(1);
    expect(yearAtChrono(-1e9, range)).toBe(range.startYear);
    expect(yearAtChrono(1e9, range)).toBe(range.endYear);
    expect(clampYear(0, range)).toBe(-1);
    expect(clampYear(5000, range)).toBe(range.endYear);
  });

  it('范围取自数据覆盖区间', () => {
    expect(range).toEqual({ startYear: -841, endYear: 1949 });
  });
});

describe('像素映射', () => {
  it('中心像素对应中心年份', () => {
    const ppy = pxPerYear(720, 200);
    const viewStart = viewStartChrono(yearToChrono(1632), 200);
    expect(ppy).toBeCloseTo(3.6);
    expect(offsetOfChrono(yearToChrono(1632), viewStart, ppy)).toBeCloseTo(360);
    expect(yearAtChrono(chronoAtOffset(360, viewStart, ppy), range)).toBe(1632);
  });

  it('前 1 年与公元 1 年只隔一个单元格', () => {
    const ppy = pxPerYear(720, 200);
    const viewStart = viewStartChrono(yearToChrono(-1), 200);
    expect(
      offsetOfChrono(yearToChrono(1), viewStart, ppy) -
        offsetOfChrono(yearToChrono(-1), viewStart, ppy),
    ).toBeCloseTo(ppy);
  });
});

describe('主朝代段', () => {
  it('首尾对齐范围、相邻段连续且不含 0 年', () => {
    expect(segments[0].startYear).toBe(-841);
    expect(segments[segments.length - 1].endYear).toBe(1949);
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      expect(segment.startYear).toBeLessThanOrEqual(segment.endYear);
      expect(segment.startYear).not.toBe(0);
      expect(segment.endYear).not.toBe(0);
      if (i === 0) continue;
      const prev = segments[i - 1];
      const contiguous =
        segment.startYear === prev.endYear + 1 || (prev.endYear === -1 && segment.startYear === 1);
      expect(contiguous).toBe(true);
    }
    expect(new Set(segments.map((s) => s.key)).size).toBe(segments.length);
  });

  it('与 primaryAtYear 口径一致', () => {
    for (let year = range.startYear; year <= range.endYear; year += 37) {
      if (year === 0) continue;
      const primary = primaryAtYear(dataset, year);
      expect(segmentAtYear(segments, year)?.dynastyId).toBe(primary?.dynasty?.id ?? '');
    }
  });

  it('典型年份归属', () => {
    expect(segmentAtYear(segments, -841)?.name).toBe('周');
    expect(segmentAtYear(segments, 1632)?.name).toBe('明');
    expect(segmentAtYear(segments, 1949)?.name).toBe('民国');
  });

  it('同一时期的相邻段深浅交替', () => {
    for (let i = 1; i < segments.length; i++) {
      if (segments[i].period !== segments[i - 1].period) {
        expect(segments[i].tone).toBe(0);
      } else {
        expect(segments[i].tone).not.toBe(segments[i - 1].tone);
      }
    }
  });

  it('只返回与视窗相交的段', () => {
    const viewStart = viewStartChrono(yearToChrono(1632), 200);
    const visible = segmentsInView(segments, viewStart, 200);
    expect(visible.map((s) => s.name)).toContain('明');
    for (const segment of visible) {
      const bounds = segmentChronoBounds(segment);
      expect(bounds.end).toBeGreaterThanOrEqual(viewStart);
      expect(bounds.start).toBeLessThanOrEqual(viewStart + 200);
    }
    expect(
      segmentsInView(segments, viewStartChrono(yearToChrono(-841), 200), 200).map((s) => s.name),
    ).not.toContain('明');
  });

  it('段边界按整年单元格计算', () => {
    const qin = segmentAtYear(segments, -221);
    expect(qin).toBeDefined();
    const bounds = segmentChronoBounds(qin!);
    expect(bounds.end - bounds.start).toBe(qin!.endYear - qin!.startYear + 1);
  });
});

describe('刻度', () => {
  it('步长保证相邻标签间距不小于 60px', () => {
    expect(tickStep(14.4)).toBe(5);
    expect(tickStep(3.6)).toBe(25);
    expect(tickStep(0.72)).toBe(100);
    expect(tickStep(0.32)).toBe(200);
    expect(tickStep(0.01)).toBe(1000);
    for (const span of ZOOM_SPANS) {
      for (const width of [320, 720]) {
        const ppy = pxPerYear(width, span);
        expect(tickStep(ppy) * ppy).toBeGreaterThanOrEqual(60);
      }
    }
  });

  it('跳过 0 年且不越出范围', () => {
    const fine = ticksInView(viewStartChrono(yearToChrono(1), 20), 20, 100, range);
    const years = fine.ticks.map((t) => t.year);
    expect(fine.step).toBe(1);
    expect(years).toContain(-1);
    expect(years).toContain(1);
    expect(years).not.toContain(0);

    const tail = ticksInView(viewStartChrono(yearToChrono(1949), 200), 200, 3.6, range);
    expect(tail.ticks.every((t) => t.year <= 1949)).toBe(true);
    const head = ticksInView(viewStartChrono(yearToChrono(-841), 200), 200, 3.6, range);
    expect(head.ticks.every((t) => t.year >= -841)).toBe(true);
  });
});

describe('年份参数与跳转输入', () => {
  it('仅接受范围内、不含 0 的整数', () => {
    expect(parseTimelineYear('1632', range)).toBe(1632);
    expect(parseTimelineYear('-841', range)).toBe(-841);
    expect(parseTimelineYear('0', range)).toBeNull();
    expect(parseTimelineYear('1950', range)).toBeNull();
    expect(parseTimelineYear('-842', range)).toBeNull();
    expect(parseTimelineYear('1632.5', range)).toBeNull();
    expect(parseTimelineYear('abc', range)).toBeNull();
    expect(parseTimelineYear(null, range)).toBeNull();
  });

  it('跳转输入支持公元年写法，拒绝年号与越界年份', () => {
    expect(resolveJumpInput('1632', index, range)).toEqual({ ok: true, year: 1632 });
    expect(resolveJumpInput('前841', index, range)).toEqual({ ok: true, year: -841 });
    expect(resolveJumpInput('公元1632年', index, range)).toEqual({ ok: true, year: 1632 });
    expect(resolveJumpInput('-221', index, range)).toEqual({ ok: true, year: -221 });
    expect(resolveJumpInput('0', index, range)).toEqual({
      ok: false,
      message: '请输入公元年份（如 1632、前841）',
    });
    expect(resolveJumpInput('崇祯五年', index, range).ok).toBe(false);
    expect(resolveJumpInput('1950', index, range)).toEqual({
      ok: false,
      message: '年份需在 前841—1949 之间',
    });
  });
});
