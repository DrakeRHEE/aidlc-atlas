// U11 BR84.6 (C26 intent.detail.cost): the cost number of the intent detail summary tab,
// filled by U5 from the existing /cost/summary?level=intent&key=<intentKey> (no new API). The
// slot draws its own states: loading, failed ('불러오지 못함'), no cost information (the reason
// text of the intent list cells) and the amount with its estimate mark.
// U40 (BR402.1, BR402.7): the slot is one cell of the KPI row now - it draws the whole
// metric-size card (label, number, a two-line secondary place) so the row keeps one height in
// every state: while loading the number place is the still grey bar, a failure or no cost
// information puts "—" in the number place and the earlier wording in the secondary line. The
// amount, its estimate mark, "진행 중" and every test id are unchanged.
import { useCallback, type ReactNode } from 'react';
import {
  NO_INFO_REASONS,
  type CostSummary,
  type NoInfoReason,
} from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { MetricCard, ValueSkeleton } from '../app-shell/visual/index.ts';
import { fetchCostSummary } from './api.ts';
import { EstimateAmount } from './EstimateAmount.tsx';
import { reasonText } from './format.ts';
import { Failed, useCostLoad } from './slots/CostSlots.tsx';

/** Why an intent has no cost: the first reason the summary counts, else no cost record. */
export function noInfoReasonOf(summary: CostSummary): NoInfoReason | null {
  if (summary.includedIntentCount > 0) return null;
  return NO_INFO_REASONS.find((r) => summary.excludedByReason[r] > 0) ?? 'no-cost-record';
}

export function IntentCost({ context }: SlotProps) {
  const t = useT();
  const intentKey = context.intentKey ?? '';
  const load = useCallback(
    () => fetchCostSummary({ level: 'intent', key: intentKey }).then((r) => r.data),
    [intentKey],
  );
  const { value, failed } = useCostLoad(intentKey ? `cost:intent:${intentKey}` : null, load);
  // The same dash in both languages (no message of its own).
  let number: ReactNode = '—';
  let secondary: ReactNode = null;
  const reason = value === null ? null : noInfoReasonOf(value);
  if (failed) secondary = <Failed />;
  else if (value === null) {
    number = (
      <span data-testid="u5-slot-intent-detail-pending">
        <ValueSkeleton busyLabel={t('u5.loading')} />
      </span>
    );
  } else if (reason !== null) {
    secondary = (
      <span data-testid="u5-slot-intent-detail-none">
        {t('u5.noInfoWithReason', { reason: reasonText(t, reason) })}
      </span>
    );
  } else {
    number = (
      <span data-testid="u5-slot-intent-detail">
        <EstimateAmount usd={value.totalUsd} testId="u5-slot-intent-detail-value" />
        {value.inProgressIntentCount > 0 ? ` ${t('u5.inProgress')}` : ''}
      </span>
    );
  }
  return (
    <MetricCard
      label={t('u5.slot.column')}
      value={number}
      secondary={secondary}
      numberSize="metric"
      secondaryLines={2}
    />
  );
}
