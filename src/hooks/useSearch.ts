import { useMemo } from 'react';
import { chronicleIndex, dataset } from '../data/index.ts';
import { parse, type Resolution } from '../lib/parse.ts';
import { suggestionsFor, type Suggestion } from '../lib/search.ts';
import { useDebouncedValue } from './useDebouncedValue.ts';

export interface SearchState {
  resolution: Resolution;
  suggestions: Suggestion[];
}

/** 输入防抖 150ms 后解析，返回解析结果与搜索建议。 */
export function useSearch(query: string, delay = 150): SearchState {
  const debounced = useDebouncedValue(query, delay);
  const resolution = useMemo(() => parse(debounced, chronicleIndex), [debounced]);
  const suggestions = useMemo(
    () => suggestionsFor(resolution, chronicleIndex, dataset),
    [resolution],
  );
  return { resolution, suggestions };
}
