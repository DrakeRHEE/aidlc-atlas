// U11 BR84.6 (C26 intent.detail.cost): the cost number of the intent detail summary tab,
// filled by U5 from the existing /cost/summary?level=intent&key=<intentKey> (no new API). The
// slot draws its own states: loading (spinner), failed ('불러오지 못함'), no cost information
// (the reason text of the intent list cells) and the amount with its estimate mark.
// U18 (BR118.3): the summary tab already wraps this slot in the shared MetricCard frame
// (SummaryTab.tsx, U11), so the amount renders through MetricCard's value line - the slot's
// own hand-drawn big-number variant (the last one) is removed; values and test ids unchanged.
import Box from '@cloudscape-design/components/box';
import Spinner from '@cloudscape-design/components/spinner';
import { useCallback } from 'react';
import {
  NO_INFO_REASONS,
  type CostSummary,
  type NoInfoReason,
} from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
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
  if (failed) return <Failed />;
  if (value === null) {
    return (
      <span data-testid="u5-slot-intent-detail-pending">
        <Spinner />
      </span>
    );
  }
  const reason = noInfoReasonOf(value);
  if (reason !== null) {
    return (
      <Box data-testid="u5-slot-intent-detail-none">
        {t('u5.noInfoWithReason', { reason: reasonText(t, reason) })}
      </Box>
    );
  }
  return (
    <span data-testid="u5-slot-intent-detail">
      <EstimateAmount usd={value.totalUsd} testId="u5-slot-intent-detail-value" />
      {value.inProgressIntentCount > 0 ? ` ${t('u5.inProgress')}` : ''}
    </span>
  );
}
