import { buildIndex, type ChronicleIndex } from '../lib/index.ts';
import type { Dataset, Dynasty, Era, Meta, Regime, Ruler } from '../lib/types.ts';
import dynastiesJson from './dynasties.json' with { type: 'json' };
import erasJson from './eras.json' with { type: 'json' };
import metaJson from './meta.json' with { type: 'json' };
import regimesJson from './regimes.json' with { type: 'json' };
import rulersJson from './rulers.json' with { type: 'json' };

export const dataset: Dataset = {
  meta: metaJson as unknown as Meta,
  dynasties: dynastiesJson as unknown as Dynasty[],
  regimes: regimesJson as unknown as Regime[],
  rulers: rulersJson as unknown as Ruler[],
  eras: erasJson as unknown as Era[],
};

export const chronicleIndex: ChronicleIndex = buildIndex(dataset);
