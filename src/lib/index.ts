import { normalize } from './parse.ts';
import type { CoveredRange, Dataset, Dynasty, Era, Regime, Ruler } from './types.ts';

export interface ChronicleIndex {
  eras: Era[];
  eraById: Map<string, Era>;
  regimeById: Map<string, Regime>;
  rulerById: Map<string, Ruler>;
  dynastyById: Map<string, Dynasty>;
  erasByAlias: Map<string, string[]>;
  coveredRanges: CoveredRange[];
}

/** 构建只读内存索引：id 映射、别名 → 纪年、覆盖区间。数据量小，O(n) 构建即可。 */
export function buildIndex(dataset: Dataset): ChronicleIndex {
  const eraById = new Map<string, Era>();
  const regimeById = new Map<string, Regime>();
  const rulerById = new Map<string, Ruler>();
  const dynastyById = new Map<string, Dynasty>();
  const erasByAlias = new Map<string, string[]>();

  for (const era of dataset.eras) {
    eraById.set(era.id, era);
    const addTerm = (term: string) => {
      const key = normalize(term);
      if (!key) return;
      const list = erasByAlias.get(key) ?? [];
      if (!list.includes(era.id)) list.push(era.id);
      erasByAlias.set(key, list);
    };
    addTerm(era.name);
    for (const alias of era.aliases ?? []) addTerm(alias);
  }
  for (const regime of dataset.regimes) regimeById.set(regime.id, regime);
  for (const ruler of dataset.rulers) rulerById.set(ruler.id, ruler);
  for (const dynasty of dataset.dynasties) dynastyById.set(dynasty.id, dynasty);

  return {
    eras: dataset.eras,
    eraById,
    regimeById,
    rulerById,
    dynastyById,
    erasByAlias,
    coveredRanges: dataset.meta.coveredRanges,
  };
}
