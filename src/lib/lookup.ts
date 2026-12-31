import type { ChronicleIndex } from './index.ts';
import type { Dataset, Dynasty, Era, Legitimacy, Regime, Ruler } from './types.ts';

export const LEGITIMACY_ORDER: Record<Legitimacy, number> = { main: 0, regime: 1, rebel: 2 };

export const LEGITIMACY_LABEL: Record<Legitimacy, string> = {
  main: '主体政权',
  regime: '并存政权',
  rebel: '民变 / 短命政权',
};

export interface EraEntry {
  era: Era;
  n: number;
  regime: Regime;
  dynasty?: Dynasty;
  ruler?: Ruler;
}

export function sortRegimes(regimes: Regime[]): Regime[] {
  return [...regimes].sort(
    (a, b) =>
      LEGITIMACY_ORDER[a.legitimacy] - LEGITIMACY_ORDER[b.legitimacy] ||
      a.startYear - b.startYear ||
      a.id.localeCompare(b.id),
  );
}

export function regimesOfDynasty(dataset: Dataset, dynastyId: string): Regime[] {
  return sortRegimes(dataset.regimes.filter((r) => r.dynastyId === dynastyId));
}

export function erasOfRegime(dataset: Dataset, regimeId: string): Era[] {
  return dataset.eras
    .filter((e) => e.regimeId === regimeId)
    .sort(
      (a, b) =>
        a.firstYear - b.firstYear || a.lastYear - b.lastYear || a.id.localeCompare(b.id),
    );
}

export function rulersOfRegime(dataset: Dataset, regimeId: string): Ruler[] {
  return dataset.rulers
    .filter((r) => r.regimeId === regimeId)
    .sort((a, b) => a.reignStart - b.reignStart || a.id.localeCompare(b.id));
}

export function erasOfRuler(dataset: Dataset, rulerId: string): Era[] {
  return dataset.eras
    .filter((e) => e.rulerId === rulerId)
    .sort((a, b) => a.firstYear - b.firstYear || a.id.localeCompare(b.id));
}

/** 按时期分组朝代（保持 dynasty.order 排序与首次出现顺序）。 */
export function periodsOfDynasties(dataset: Dataset): { period: string; dynasties: Dynasty[] }[] {
  const sorted = [...dataset.dynasties].sort((a, b) => a.order - b.order);
  const groups = new Map<string, Dynasty[]>();
  for (const d of sorted) {
    const list = groups.get(d.period) ?? [];
    list.push(d);
    groups.set(d.period, list);
  }
  return [...groups.entries()].map(([period, dynasties]) => ({ period, dynasties }));
}

export function dynastyOfRegime(dataset: Dataset, regime: Regime): Dynasty | undefined {
  return dataset.dynasties.find((d) => d.id === regime.dynastyId);
}

/** 某公元年的全部并列纪年，按 主次 → 朝代顺序 → 政权起始 → 纪年起始 排序。 */
export function yearEntries(dataset: Dataset, year: number): EraEntry[] {
  const entries: EraEntry[] = [];
  for (const era of dataset.eras) {
    const base = era.countBaseYear ?? era.firstYear;
    if (year < era.firstYear || year > era.lastYear) continue;
    const regime = dataset.regimes.find((r) => r.id === era.regimeId);
    if (!regime) continue;
    const dynasty = dataset.dynasties.find((d) => d.id === regime.dynastyId);
    const ruler = era.rulerId ? dataset.rulers.find((r) => r.id === era.rulerId) : undefined;
    const n = year - base + 1;
    if (n < era.firstYear - base + 1 || n > era.lastYear - base + 1) continue;
    entries.push({ era, n, regime, dynasty, ruler });
  }
  return entries.sort(
    (a, b) =>
      LEGITIMACY_ORDER[a.regime.legitimacy] - LEGITIMACY_ORDER[b.regime.legitimacy] ||
      (a.dynasty?.order ?? 999) - (b.dynasty?.order ?? 999) ||
      a.regime.startYear - b.regime.startYear ||
      a.era.firstYear - b.era.firstYear ||
      a.era.id.localeCompare(b.era.id),
  );
}

export function groupByLegitimacy(
  entries: EraEntry[],
): { legitimacy: Legitimacy; label: string; entries: EraEntry[] }[] {
  const groups: { legitimacy: Legitimacy; label: string; entries: EraEntry[] }[] = [];
  for (const legitimacy of ['main', 'regime', 'rebel'] as const) {
    const list = entries.filter((e) => e.regime.legitimacy === legitimacy);
    if (list.length > 0) groups.push({ legitimacy, label: LEGITIMACY_LABEL[legitimacy], entries: list });
  }
  return groups;
}

/** 某年「代表性」纪年（按主次排序后的第一条）。 */
export function primaryAtYear(dataset: Dataset, year: number): EraEntry | null {
  return yearEntries(dataset, year)[0] ?? null;
}

/** 同政权内相邻年号（按时间排序）。 */
export function adjacentEras(dataset: Dataset, era: Era): { prev: Era | null; next: Era | null } {
  const list = erasOfRegime(dataset, era.regimeId);
  const i = list.findIndex((e) => e.id === era.id);
  return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
}

/** 年份是否在数据覆盖范围内。 */
export function isYearCovered(index: ChronicleIndex, year: number): boolean {
  return index.coveredRanges.some((r) => year >= r.startYear && year <= r.endYear);
}

/** 年份区间内的上一年 / 下一年（按无公元 0 年规则，且限定在覆盖范围内）。 */
export function stepYear(
  index: ChronicleIndex,
  year: number,
  delta: 1 | -1,
): number | null {
  const target = delta === 1 ? (year === -1 ? 1 : year + 1) : year === 1 ? -1 : year - 1;
  if (!index.coveredRanges.some((r) => target >= r.startYear && target <= r.endYear)) return null;
  return target;
}
