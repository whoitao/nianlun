import { eraYearToAd, ganzhiOf } from './convert.ts';
import { formatAdYear, formatEraYear, formatYearRange, formatYearShort } from './format.ts';
import type { ChronicleIndex } from './index.ts';
import { isYearCovered, primaryAtYear } from './lookup.ts';
import { normalize as normalizeKey, type Resolution } from './parse.ts';
import type { Dataset } from './types.ts';

export interface Suggestion {
  key: string;
  label: string;
  hint: string;
  to: string;
}

/** 确定性结果直接跳转的目标地址；需要用户消歧/选择的类型返回 null。 */
export function resolveTarget(res: Resolution): string | null {
  switch (res.type) {
    case 'ad-year':
      return `/year/${res.year}`;
    case 'era-year':
      return `/year/${res.year}?era=${res.eraId}`;
    case 'era':
      return `/era/${res.eraId}`;
    default:
      return null;
  }
}

function rulerText(index: ChronicleIndex, rulerId?: string): string {
  if (!rulerId) return '';
  const r = index.rulerById.get(rulerId);
  if (!r) return '';
  return r.personalName ? `${r.name} ${r.personalName}` : r.name;
}

function eraHint(index: ChronicleIndex, eraId: string): string {
  const era = index.eraById.get(eraId);
  if (!era) return '';
  const regime = index.regimeById.get(era.regimeId);
  const parts = [regime?.name, formatYearRange(era.firstYear, era.lastYear)].filter(Boolean);
  return parts.join(' · ');
}

/** 根据解析结果生成搜索建议（下拉与原地结果共用同一套语义）。 */
export function suggestionsFor(
  res: Resolution,
  index: ChronicleIndex,
  dataset: Dataset,
): Suggestion[] {
  const list: Suggestion[] = [];
  switch (res.type) {
    case 'ad-year': {
      const { ganzhi, zodiac } = ganzhiOf(res.year);
      list.push({
        key: `ad-${res.year}`,
        label: formatAdYear(res.year),
        hint: `${ganzhi}年（${zodiac}）· ${isYearCovered(index, res.year) ? '查看当年全部纪年' : '无年号纪年'}`,
        to: `/year/${res.year}`,
      });
      break;
    }
    case 'era-year': {
      const era = index.eraById.get(res.eraId);
      if (!era) break;
      const regime = index.regimeById.get(era.regimeId);
      list.push({
        key: `era-year-${era.id}-${res.n}`,
        label: formatEraYear(era.name, res.n),
        hint: [formatAdYear(res.year), regime?.name, rulerText(index, era.rulerId)]
          .filter(Boolean)
          .join(' · '),
        to: `/year/${res.year}?era=${era.id}`,
      });
      break;
    }
    case 'era': {
      const era = index.eraById.get(res.eraId);
      if (!era) break;
      const regime = index.regimeById.get(era.regimeId);
      list.push({
        key: `era-${era.id}`,
        label: era.name,
        hint: `${regime?.name ?? ''} · ${formatYearRange(era.firstYear, era.lastYear)} 共 ${era.lastYear - era.firstYear + 1} 年`,
        to: `/era/${era.id}`,
      });
      break;
    }
    case 'ganzhi': {
      for (const y of res.years.slice(0, 8)) {
        const p = primaryAtYear(dataset, y);
        list.push({
          key: `gz-${y}`,
          label: formatAdYear(y),
          hint: p ? `${formatEraYear(p.era.name, p.n)} · ${p.regime.name}` : '查看当年纪年',
          to: `/year/${y}`,
        });
      }
      break;
    }
    case 'ambiguous': {
      for (const c of res.candidates) {
        const era = index.eraById.get(c.eraId);
        if (!era) continue;
        if (res.n === null) {
          list.push({
            key: `amb-${era.id}`,
            label: era.name,
            hint: eraHint(index, era.id),
            to: `/era/${era.id}`,
          });
        } else if (c.year !== null) {
          list.push({
            key: `amb-${era.id}-${res.n}`,
            label: formatEraYear(era.name, res.n),
            hint: `${formatAdYear(c.year)} · ${eraHint(index, era.id)}`,
            to: `/year/${c.year}?era=${era.id}`,
          });
        } else {
          const regime = index.regimeById.get(era.regimeId);
          const total = era.lastYear - era.firstYear + 1;
          list.push({
            key: `amb-${era.id}-out`,
            label: formatEraYear(era.name, res.n),
            hint: `${regime?.name ?? ''} · 此年号共 ${total} 年（${formatYearRange(era.firstYear, era.lastYear)}），年次超出范围`,
            to: `/era/${era.id}`,
          });
        }
      }
      break;
    }
    case 'out-of-range': {
      const era = index.eraById.get(res.eraId);
      if (!era) break;
      list.push({
        key: `oor-${era.id}`,
        label: `${era.name}（仅 ${res.max} 年）`,
        hint: `${eraHint(index, era.id)} · ${res.min}—${res.max} 年次`,
        to: `/era/${era.id}`,
      });
      list.push({
        key: `oor-${era.id}-last`,
        label: formatEraYear(era.name, res.max),
        hint: `末年 · ${formatAdYear(era.lastYear)}`,
        to: `/year/${era.lastYear}?era=${era.id}`,
      });
      break;
    }
    case 'fuzzy': {
      for (const c of res.candidates) {
        const era = index.eraById.get(c.eraId);
        if (!era) continue;
        const y = res.n !== null ? eraYearToAd(era, res.n) : null;
        if (res.n !== null && y !== null) {
          list.push({
            key: `fuzzy-${era.id}-${res.n}`,
            label: formatEraYear(era.name, res.n),
            hint: `${formatAdYear(y)} · ${eraHint(index, era.id)}`,
            to: `/year/${y}?era=${era.id}`,
          });
        } else {
          list.push({
            key: `fuzzy-${era.id}`,
            label: era.name,
            hint: eraHint(index, era.id),
            to: `/era/${era.id}`,
          });
        }
      }
      break;
    }
    case 'invalid':
      break;
  }
  return list.slice(0, 8);
}

/** 越界提示：返回可读文案（如「崇祯仅有 17 年（1628—1644）」）。 */
export function outOfRangeMessage(
  res: Extract<Resolution, { type: 'out-of-range' }>,
  index: ChronicleIndex,
): string {
  const era = index.eraById.get(res.eraId);
  if (!era) return '';
  return `${era.name}仅有 ${res.max} 年（${formatYearShort(era.firstYear)}—${formatYearShort(era.lastYear)}）`;
}

/** 浏览页筛选：先按别名索引精确命中，再按年号 / 别名 / 政权 / 朝代名称子串过滤。 */
export function filterEras(query: string, index: ChronicleIndex, dataset: Dataset) {
  const q = query.trim();
  if (!q) return [];
  const normalized = normalizeKey(q);
  const exact = index.erasByAlias.get(normalized) ?? [];
  if (exact.length > 0) {
    return exact.map((id) => index.eraById.get(id)).filter((e): e is NonNullable<typeof e> => !!e);
  }
  const lower = q.toLowerCase();
  const hit = (text: string | undefined) => (text ? text.toLowerCase().includes(lower) : false);
  return dataset.eras
    .filter((era) => {
      const regime = index.regimeById.get(era.regimeId);
      const dynasty = regime ? index.dynastyById.get(regime.dynastyId) : undefined;
      return (
        hit(era.name) ||
        (era.aliases ?? []).some((a) => hit(a)) ||
        hit(regime?.name) ||
        hit(dynasty?.name)
      );
    })
    .slice(0, 80);
}
