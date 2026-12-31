import { toChineseNumber } from './chineseNumber.ts';

/** 公元年展示：公元前221年 / 公元86年 / 1632年（>1000 年省略「公元」） */
export function formatAdYear(year: number): string {
  if (year < 0) return `公元前${-year}年`;
  if (year <= 1000) return `公元${year}年`;
  return `${year}年`;
}

/** 纪年 + 年次展示：崇祯元年 / 崇祯五年 / 康熙六十一年 */
export function formatEraYear(eraName: string, n: number): string {
  if (n === 1) return `${eraName}元年`;
  const cn = toChineseNumber(n);
  return `${eraName}${cn ?? n}年`;
}

/** 页面标题用长格式：公元前 221 年 / 公元 1632 年 */
export function formatAdYearLong(year: number): string {
  if (year < 0) return `公元前 ${-year} 年`;
  return `公元 ${year} 年`;
}

/** 短年份：前221 / 1632 */
export function formatYearShort(year: number): string {
  return year < 0 ? `前${-year}` : `${year}`;
}

/** 年份区间：前221—前206 / 1628—1644；起止相同时只显示一年 */
export function formatYearRange(start: number, end: number): string {
  if (start === end) return formatYearShort(start);
  return `${formatYearShort(start)}—${formatYearShort(end)}`;
}
