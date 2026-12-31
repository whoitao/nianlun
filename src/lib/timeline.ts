import { formatYearRange } from './format.ts';
import type { ChronicleIndex } from './index.ts';
import { LEGITIMACY_ORDER } from './lookup.ts';
import { parse } from './parse.ts';
import type { Dataset, Dynasty, Era, Regime } from './types.ts';

/** 视窗跨度档位（年），每档相差 100 年。全段总览由缩略索引条承担，不作为可缩放档位。 */
export const ZOOM_SPANS: readonly number[] = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
export const DEFAULT_SPAN_INDEX = 2;

/** 公元前 1 年与公元 1 年之间的序数分界（无公元 0 年）。 */
export const EPOCH_BOUNDARY_CHRONO = -0.5;

const TICK_STEPS = [1, 5, 10, 25, 50, 100, 200, 500, 1000];
const MIN_TICK_GAP = 60;

export interface TimelineRange {
  startYear: number;
  endYear: number;
}

export interface TimelineSegment {
  key: string;
  dynastyId: string;
  regimeId: string;
  period: string;
  name: string;
  startYear: number;
  endYear: number;
  /** 同属一个时期的相邻段交替深浅，便于区分 */
  tone: 0 | 1;
}

export interface TimelineTick {
  year: number;
  chrono: number;
  major: boolean;
}

interface PrimaryRef {
  era: Era;
  regime: Regime;
  dynasty?: Dynasty;
}

/** 无公元 0 年的序数映射：前 1 年 = -1，公元 1 年 = 0，相邻年份序数差恒为 1。 */
export function yearToChrono(year: number): number {
  return year < 0 ? year : year - 1;
}

export function chronoToYear(chrono: number): number {
  return chrono < 0 ? chrono : chrono + 1;
}

export function timelineRange(dataset: Dataset): TimelineRange {
  const ranges = dataset.meta.coveredRanges;
  if (ranges.length === 0) {
    return { startYear: dataset.meta.range.startYear, endYear: dataset.meta.range.endYear };
  }
  return {
    startYear: Math.min(...ranges.map((r) => r.startYear)),
    endYear: Math.max(...ranges.map((r) => r.endYear)),
  };
}

export function clampChrono(chrono: number, range: TimelineRange): number {
  const min = yearToChrono(range.startYear);
  const max = yearToChrono(range.endYear);
  return Math.min(max, Math.max(min, chrono));
}

/** 连续序数 → 整数年份（钳制在范围内，永不为 0）。 */
export function yearAtChrono(chrono: number, range: TimelineRange): number {
  return chronoToYear(Math.round(clampChrono(chrono, range)));
}

export function clampYear(year: number, range: TimelineRange): number {
  return yearAtChrono(yearToChrono(year), range);
}

export function pxPerYear(viewportSize: number, span: number): number {
  return span > 0 ? viewportSize / span : 0;
}

export function viewStartChrono(centerChrono: number, span: number): number {
  return centerChrono - span / 2;
}

/** 序数 → 沿轴偏移（像素）；横轴为 x，竖轴为 y。 */
export function offsetOfChrono(chrono: number, viewStart: number, ppy: number): number {
  return (chrono - viewStart) * ppy;
}

export function chronoAtOffset(offset: number, viewStart: number, ppy: number): number {
  return ppy > 0 ? viewStart + offset / ppy : viewStart;
}

export function segmentChronoBounds(segment: TimelineSegment): { start: number; end: number } {
  return {
    start: yearToChrono(segment.startYear) - 0.5,
    end: yearToChrono(segment.endYear) + 0.5,
  };
}

// 预解析 era → regime / dynasty，避免逐年重复查找；排序口径与 lookup.yearEntries 保持一致
function primaryRefs(dataset: Dataset): PrimaryRef[] {
  const regimeById = new Map(dataset.regimes.map((r) => [r.id, r]));
  const dynastyById = new Map(dataset.dynasties.map((d) => [d.id, d]));
  const refs: PrimaryRef[] = [];
  for (const era of dataset.eras) {
    const regime = regimeById.get(era.regimeId);
    if (!regime) continue;
    refs.push({ era, regime, dynasty: dynastyById.get(regime.dynastyId) });
  }
  return refs;
}

function comparePrimary(a: PrimaryRef, b: PrimaryRef): number {
  return (
    LEGITIMACY_ORDER[a.regime.legitimacy] - LEGITIMACY_ORDER[b.regime.legitimacy] ||
    (a.dynasty?.order ?? 999) - (b.dynasty?.order ?? 999) ||
    a.regime.startYear - b.regime.startYear ||
    a.era.firstYear - b.era.firstYear ||
    a.era.id.localeCompare(b.era.id)
  );
}

function primaryAt(refs: PrimaryRef[], year: number): PrimaryRef | null {
  let best: PrimaryRef | null = null;
  for (const ref of refs) {
    if (year < ref.era.firstYear || year > ref.era.lastYear) continue;
    if (!best || comparePrimary(ref, best) < 0) best = ref;
  }
  return best;
}

/** 主朝代段：逐年取主纪年所属朝代，连续相同者合并为一段。 */
export function buildSegments(dataset: Dataset, range: TimelineRange): TimelineSegment[] {
  const refs = primaryRefs(dataset);
  const segments: TimelineSegment[] = [];
  let current: TimelineSegment | null = null;
  let currentGroup = '';

  for (let year = range.startYear; year <= range.endYear; year++) {
    if (year === 0) continue;
    const primary = primaryAt(refs, year);
    if (!primary) {
      current = null;
      currentGroup = '';
      continue;
    }
    const group = primary.dynasty ? `dynasty:${primary.dynasty.id}` : `regime:${primary.regime.id}`;
    if (current && group === currentGroup) {
      current.endYear = year;
      continue;
    }
    const period = primary.dynasty?.period ?? primary.regime.name;
    const tone: 0 | 1 = current && current.period === period ? (current.tone === 0 ? 1 : 0) : 0;
    current = {
      key: `${group}:${year}`,
      dynastyId: primary.dynasty?.id ?? '',
      regimeId: primary.regime.id,
      period,
      name: primary.dynasty?.name ?? primary.regime.name,
      startYear: year,
      endYear: year,
      tone,
    };
    currentGroup = group;
    segments.push(current);
  }
  return segments;
}

export function segmentsInView(
  segments: TimelineSegment[],
  viewStart: number,
  span: number,
): TimelineSegment[] {
  const viewEnd = viewStart + span;
  return segments.filter((segment) => {
    const { start, end } = segmentChronoBounds(segment);
    return end >= viewStart && start <= viewEnd;
  });
}

export function segmentAtYear(
  segments: TimelineSegment[],
  year: number,
): TimelineSegment | undefined {
  return segments.find((segment) => year >= segment.startYear && year <= segment.endYear);
}

/** 刻度步长：首个使相邻标签间距 ≥ 60px 的候选步长。 */
export function tickStep(ppy: number): number {
  for (const step of TICK_STEPS) {
    if (step * ppy >= MIN_TICK_GAP) return step;
  }
  return TICK_STEPS[TICK_STEPS.length - 1];
}

export function ticksInView(
  viewStart: number,
  span: number,
  ppy: number,
  range: TimelineRange,
): { step: number; ticks: TimelineTick[] } {
  const step = tickStep(ppy);
  const minor = step >= 5 ? step / 5 : 0;
  const min = yearToChrono(range.startYear);
  const max = yearToChrono(range.endYear);
  const from = Math.max(min, Math.ceil(viewStart - 0.5));
  const to = Math.min(max, Math.floor(viewStart + span - 0.5));
  const ticks: TimelineTick[] = [];
  for (let chrono = from; chrono <= to; chrono++) {
    const year = chronoToYear(chrono);
    const major = year % step === 0;
    if (major || (minor > 0 && year % minor === 0)) ticks.push({ year, chrono, major });
  }
  return { step, ticks };
}

/** URL / 外部传入的年份参数：仅接受范围内、不含 0 的整数。 */
export function parseTimelineYear(
  raw: string | null | undefined,
  range: TimelineRange,
): number | null {
  if (!raw || !/^-?\d+$/.test(raw)) return null;
  const year = Number(raw);
  if (!Number.isSafeInteger(year) || year === 0) return null;
  if (year < range.startYear || year > range.endYear) return null;
  return year;
}

export type JumpResolution = { ok: true; year: number } | { ok: false; message: string };

/** 年份跳转输入：仅接受公元年（可写「前841」「-221」「公元1632年」）。 */
export function resolveJumpInput(
  input: string,
  index: ChronicleIndex,
  range: TimelineRange,
): JumpResolution {
  const result = parse(input, index);
  if (result.type !== 'ad-year') {
    return { ok: false, message: '请输入公元年份（如 1632、前841）' };
  }
  if (result.year < range.startYear || result.year > range.endYear) {
    return { ok: false, message: `年份需在 ${formatYearRange(range.startYear, range.endYear)} 之间` };
  }
  return { ok: true, year: result.year };
}
