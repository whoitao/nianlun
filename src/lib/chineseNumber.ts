const CN_DIGIT: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const DIGIT_CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** 解析 1—99 的中文数字或阿拉伯数字串；「零/〇」、0、越界或无法解析返回 null。 */
export function parseChineseNumber(input: string): number | null {
  const s = input.trim();
  if (s === '') return null;
  if (/^[0-9]+$/.test(s)) {
    const v = parseInt(s, 10);
    return v >= 1 && v <= 99 ? v : null;
  }
  if (s.includes('零') || s.includes('〇')) return null;
  if (s === '十') return 10;
  const teens = /^十([一二三四五六七八九])$/.exec(s);
  if (teens) return 10 + CN_DIGIT[teens[1]];
  const tens = /^([一二三四五六七八九])十([一二三四五六七八九])?$/.exec(s);
  if (tens) return CN_DIGIT[tens[1]] * 10 + (tens[2] ? CN_DIGIT[tens[2]] : 0);
  if (s.length === 1 && CN_DIGIT[s]) return CN_DIGIT[s];
  return null;
}

/** 1—99 转中文数字；越界返回 null。 */
export function toChineseNumber(n: number): string | null {
  if (!Number.isInteger(n) || n < 1 || n > 99) return null;
  if (n < 10) return DIGIT_CN[n];
  if (n === 10) return '十';
  if (n < 20) return '十' + DIGIT_CN[n - 10];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return DIGIT_CN[tens] + '十' + DIGIT_CN[ones];
}
