// The four C13 number slots U5 fills (BR42.1, W25): the dashboard card (app total, no period)
// and the project summary (that project's total), each with the estimate line, and the cost
// column of the team intent list and the intent list (one cell per row through the batch
// loader). Each slot loads on its own after the U3 screen is drawn (NFR1.48); a failure shows
// '불러오지 못함' in that place only.
import Box from '@cloudscape-design/components/box';
import Link from '@cloudscape-design/components/link';
import { useCallback, useEffect, useState } from 'react';
import type { CostSummary } from '../../../shared/contracts/index.ts';
import { useT } from '../../app-shell/messages.ts';
import type { SlotComponent, SlotProps } from '../../app-shell/registry.ts';
import { followHandler } from '../../app-shell/router.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { MetricCard, Skeleton } from '../../app-shell/visual/index.ts';
import { fetchCostSummary } from '../api.ts';
import { EstimateAmount } from '../EstimateAmount.tsx';
import { estimateLine, estimateNotes, reasonText } from '../format.ts';
import { COST_PATH } from '../paths.ts';
import { useIntentCost } from './intent-cost-loader.ts';

interface Load<T> {
  readonly value: T | null;
  readonly failed: boolean;
}

/** One request per key and data version; answers of an earlier key are dropped. */
export function useCostLoad<T>(key: string | null, load: () => Promise<T>): Load<T> {
  const { dataVersion } = useShell();
  const fullKey = key === null ? null : `${key}#${dataVersion}`;
  const [state, setState] = useState<{ key: string; value: T | null; failed: boolean } | null>(
    null,
  );
  useEffect(() => {
    if (fullKey === null) return undefined;
    let active = true;
    load().then(
      (value) => {
        if (active) setState({ key: fullKey, value, failed: false });
      },
      () => {
        if (active) setState({ key: fullKey, value: null, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [fullKey, load]);
  if (state === null || state.key !== fullKey) return { value: null, failed: false };
  return { value: state.value, failed: state.failed };
}

export function Failed() {
  const t = useT();
  return (
    <Box color="text-status-error" data-testid="u5-slot-failed">
      {t('u5.slotFailed')}
    </Box>
  );
}

/**
 * U14 (BR103.1, BR103.2): a cost number as the shared card - the label (a link when given),
 * the amount, the estimate line and its notes; the card skeleton while it loads and the
 * earlier "불러오지 못함" when it fails. The earlier test ids stay on the same parts.
 */
function SummaryCard(props: {
  label: string;
  testId: string;
  value: CostSummary | null;
  failed: boolean;
  href?: string;
}) {
  const t = useT();
  const { value, testId } = props;
  if (props.failed || value === null) {
    return (
      <>
        <Box variant="awsui-key-label">{labelOf(props)}</Box>
        {props.failed ? <Failed /> : <Skeleton shape="card" busyLabel={t('u5.pending')} />}
      </>
    );
  }
  return (
    <MetricCard
      label={props.label}
      value={<EstimateAmount usd={value.totalUsd} testId={`${testId}-value`} />}
      secondary={estimateLine(t, value)}
      {...(props.href ? { href: props.href, onFollow: followHandler(props.href) } : {})}
      testids={{ link: `${testId}-link`, secondary: `${testId}-line` }}
    >
      {estimateNotes(t, value).map((note) => (
        <Box key={note} variant="small" data-testid={`${testId}-note`}>
          {note}
        </Box>
      ))}
    </MetricCard>
  );
}

/** The label while loading or failed: a link when the card is one. */
function labelOf(props: { label: string; testId: string; href?: string }) {
  if (!props.href) return props.label;
  return (
    <Link
      href={props.href}
      onFollow={followHandler(props.href)}
      data-testid={`${props.testId}-link`}
    >
      {props.label}
    </Link>
  );
}

export function DashboardCost() {
  const t = useT();
  const load = useCallback(() => fetchCostSummary({ level: 'org' }).then((r) => r.data), []);
  const { value, failed } = useCostLoad('cost:all', load);
  return (
    <div data-testid="u5-slot-dashboard">
      <SummaryCard
        label={t('u5.slot.dashboardTitle')}
        testId="u5-slot-dashboard"
        value={value}
        failed={failed}
        href={COST_PATH}
      />
    </div>
  );
}

export function ProjectCost({ context }: SlotProps) {
  const t = useT();
  const projectKey = context.projectKey ?? '';
  const load = useCallback(
    () => fetchCostSummary({ level: 'project', key: projectKey }).then((r) => r.data),
    [projectKey],
  );
  const { value, failed } = useCostLoad(projectKey ? `cost:project:${projectKey}` : null, load);
  return (
    <div data-testid="u5-slot-project">
      <SummaryCard
        label={t('u5.slot.projectTitle')}
        testId="u5-slot-project"
        value={value}
        failed={failed}
      />
    </div>
  );
}

/** One row's cost: '$4.76*', '$10.62* 진행 중', '정보 없음 (하니스 모름)', '…'. */
export const IntentCostCell: SlotComponent = Object.assign(
  function IntentCostCell({ context }: SlotProps) {
    const t = useT();
    const { item, loading, failed } = useIntentCost(context.intentKey ?? null);
    if (failed) return <Failed />;
    if (loading) return <span data-testid="u5-slot-intent-pending">{t('u5.pending')}</span>;
    if (item === null) return null;
    if (item.status !== 'has-cost' || item.usd === null) {
      return (
        <span data-testid="u5-slot-intent-cost">
          {t('u5.noInfoWithReason', {
            reason: reasonText(t, item.noInfoReason ?? 'no-cost-record'),
          })}
        </span>
      );
    }
    return (
      <span data-testid="u5-slot-intent-cost">
        <EstimateAmount usd={item.usd} />
        {item.inProgress ? ` ${t('u5.inProgress')}` : ''}
        {item.hasUnpriced ? ` ${t('u5.partlyUnpriced')}` : ''}
      </span>
    );
  },
  { headerKey: 'u5.slot.column' },
);
