const PERIOD_COLOR_VAR: Record<string, string> = {
  先秦: 'var(--color-period-xianqin)',
  秦汉: 'var(--color-period-qinhan)',
  三国两晋南北朝: 'var(--color-period-weijin)',
  隋唐五代: 'var(--color-period-suitang)',
  宋辽金西夏: 'var(--color-period-songliao)',
  元: 'var(--color-period-yuan)',
  明清: 'var(--color-period-mingqing)',
  民国: 'var(--color-period-minguo)',
};

const FALLBACK = 'var(--color-ring-soft)';

/** 时期色（纸面低饱和色系）；tone=1 时向纸色提亮，用于区分同属一个时期的相邻朝代。 */
export function periodColor(period: string, tone: 0 | 1): string {
  const base = PERIOD_COLOR_VAR[period] ?? FALLBACK;
  return tone === 0 ? base : `color-mix(in oklab, ${base} 68%, var(--color-paper))`;
}
