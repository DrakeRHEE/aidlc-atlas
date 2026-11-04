// Shared inputs of the DOM-free export tests: a PeriodSummary typed against the contract and a
// translate function over the real U8 (and U7) message bundles, Korean or English.
import type {
  OrgSummaryRow,
  PeriodSummary,
  SummaryMetrics,
} from '../../../src/shared/contracts/index.ts';
import { formatMessage, type Translate } from '../../../src/web/app-shell/messages.ts';
import { U7_MESSAGES } from '../../../src/web/u7-demo/messages.ts';
import { U8_MESSAGES } from '../../../src/web/u8-reports-analytics/messages.ts';

export function translator(lang: 'ko' | 'en' = 'ko'): Translate {
  const bundle = {
    ...U7_MESSAGES.ko,
    ...U8_MESSAGES.ko,
    ...(lang === 'en' ? { ...U7_MESSAGES.en, ...U8_MESSAGES.en } : {}),
  };
  return (key, params) => formatMessage(bundle[key] ?? key, params);
}

export const metrics = (overrides: Partial<SummaryMetrics> = {}): SummaryMetrics => ({
  completedIntents: 1,
  inFlightIntents: 2,
  elapsedHours: 12.345,
  waitHours: 3.04,
  costUsd: '12.34',
  costExcludedIntents: 1,
  decisionCount: 7,
  ...overrides,
});

export const orgRow = (
  orgName: string,
  overrides: Partial<SummaryMetrics> = {},
  orgKey = `github.com/${orgName}`,
): OrgSummaryRow => ({
  orgKey,
  orgName,
  metrics: metrics(overrides),
});

export function summaryOf(
  rows: readonly OrgSummaryRow[],
  overrides: Partial<PeriodSummary> = {},
): PeriodSummary {
  return {
    period: { from: '2026-10-01', to: '2026-10-31', timeZone: 'Asia/Seoul' },
    dataMode: 'demo',
    generatedAt: '2026-11-04T03:00:00.000Z',
    hasActivity: true,
    totals: metrics({ completedIntents: 3 }),
    byOrg: rows,
    completedWithoutTime: 0,
    ...overrides,
  };
}
