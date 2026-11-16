// Display helpers of the U5 screens (BR39.1, BR41.2, BR41.3): '$1,234.56' with the '*'
// estimate mark, '−$0.01' differences, reason and share names, the estimate line, and the
// period presets in the server's time zone (meta.timeZone, NFR8.5). Pure functions; the
// clock is a parameter.
import {
  presetRange,
  UNSPLIT_SHARE_NAME,
  type CostPeriod,
  type CostPreset,
  type CostSummary,
  type NoInfoReason,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';

const MINUS = '−';

/** C6 text ('1234.56', '-0.01') as '$1,234.56' / '−$0.01'. */
export function usdText(usd: string): string {
  const negative = usd.startsWith('-');
  const digits = negative ? usd.slice(1) : usd;
  const [whole = '0', fraction = '00'] = digits.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? MINUS : ''}$${grouped}.${fraction}`;
}

/** An amount with the estimate mark (BR39.1): '$6.28*'. */
export const estimateText = (usd: string): string => `${usdText(usd)}*`;

export const reasonText = (t: Translate, reason: NoInfoReason): string => t(`u5.reason.${reason}`);

/** U41 (BR414.3): the internal model name shown as "기타(가격 모름)". */
export const SYNTHETIC_SHARE_NAME = '<synthetic>';

/**
 * BR41.3: record names as written; 'main' and the unsplit share get screen words. U41 (BR414.3,
 * NFR2.411): exactly '<synthetic>' (the usage tool's priceless model name) too.
 */
export function shareName(t: Translate, name: string): string {
  if (name === 'main') return t('u5.share.main');
  if (name === UNSPLIT_SHARE_NAME) return t('u5.share.unsplit');
  if (name === SYNTHETIC_SHARE_NAME) return t('u5.share.synthetic');
  return name;
}

/** BR41.2: '* 추정치 · Claude Code 작업만 · 2건 제외 (하니스 모름 2)'. */
export function estimateLine(
  t: Translate,
  s: Pick<CostSummary, 'excludedIntentCount' | 'excludedByReason'>,
): string {
  const line = t('u5.estimate.line', { count: s.excludedIntentCount });
  const parts = (Object.entries(s.excludedByReason) as Array<[NoInfoReason, number]>)
    .filter(([, n]) => n > 0)
    .map(([reason, count]) =>
      t('u5.estimate.reasonCount', { reason: reasonText(t, reason), count }),
    );
  return parts.length > 0
    ? `${line} ${t('u5.estimate.reasons', { list: parts.join(', ') })}`
    : line;
}

/** The extra estimate lines (in progress included, unpriced models included). */
export function estimateNotes(
  t: Translate,
  s: Pick<CostSummary, 'inProgressIntentCount' | 'hasUnpriced'>,
): string[] {
  const notes: string[] = [];
  if (s.inProgressIntentCount > 0) {
    notes.push(t('u5.estimate.inProgress', { count: s.inProgressIntentCount }));
  }
  if (s.hasUnpriced) notes.push(t('u5.estimate.unpriced'));
  return notes;
}

/** BR39.2: the difference line under a share table, or null when there is none. */
export function diffText(
  t: Translate,
  diffUsd: string,
  rows: CostSummary['byModel'],
): string | null {
  if (/^-?0\.00$/.test(diffUsd)) return null;
  const amount = usdText(diffUsd);
  const unpriced = rows.some((r) => r.usd === null || r.partlyUnpriced);
  return unpriced ? t('u5.diff.mixed', { amount }) : t('u5.diff.rounding', { amount });
}

/** The period as text: '전체 기간', '2026-10-01 ~ 2026-10-31', 'from' or 'to' only. */
export function periodText(t: Translate, period: CostPeriod): string {
  if (period.from && period.to) return t('u5.period.range', { from: period.from, to: period.to });
  if (period.from) return t('u5.period.from', { from: period.from });
  if (period.to) return t('u5.period.to', { to: period.to });
  return t('u5.period.allText');
}

export type PeriodChoice = CostPreset | 'custom';

/** The dates of a choice; 'custom' keeps the address's dates. */
export function choiceRange(
  choice: PeriodChoice,
  custom: CostPeriod,
  timeZone: string,
  nowMs: number,
): CostPeriod {
  return choice === 'custom' ? custom : presetRange(choice, timeZone, nowMs);
}

/** Cloudscape Pagination labels. */
export function paginationLabels(t: Translate) {
  return {
    pageLabel: (n: number) => t('u5.page.label', { n }),
    nextPageLabel: t('u5.page.next'),
    previousPageLabel: t('u5.page.previous'),
  };
}

/**
 * Bar colours with at least 3:1 against the table background (NFR7.12). U37 (BR374.4,
 * NFR3.373): the neutral data colour, not the interactive blue, on the container background;
 * var() references that follow the theme (the values are in semantic-colors.css).
 */
export const BAR_COLORS = {
  bar: 'var(--atlas-g-data-neutral)',
  background: 'var(--atlas-g-data-track)',
} as const;

function luminance(hex: string): number {
  const channel = (i: number): number => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG contrast ratio of two '#rrggbb' colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
