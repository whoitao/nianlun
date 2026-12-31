export type Legitimacy = 'main' | 'regime' | 'rebel';

export interface CoveredRange {
  startYear: number;
  endYear: number;
  label?: string;
}

export interface Meta {
  dataVersion: string;
  title: string;
  range: { startYear: number; endYear: number };
  coveredRanges: CoveredRange[];
  sources: string[];
  allowedAmbiguousNames: string[];
  yearNote?: string;
}

export interface Dynasty {
  id: string;
  name: string;
  fullName: string;
  period: string;
  startYear: number;
  endYear: number;
  order: number;
  note?: string;
}

export interface Regime {
  id: string;
  name: string;
  dynastyId: string;
  startYear: number;
  endYear: number;
  legitimacy: Legitimacy;
  note?: string;
}

export interface Ruler {
  id: string;
  name: string;
  personalName?: string;
  regimeId: string;
  reignStart: number;
  reignEnd: number;
  note?: string;
}

export type EraKind = 'era' | 'ruler' | 'republic';

export interface Era {
  id: string;
  name: string;
  kind: EraKind;
  aliases?: string[];
  regimeId: string;
  rulerId?: string;
  firstYear: number;
  lastYear: number;
  countBaseYear?: number;
  note?: string;
  source: string;
}

export interface Dataset {
  meta: Meta;
  dynasties: Dynasty[];
  regimes: Regime[];
  rulers: Ruler[];
  eras: Era[];
}
