// U13 cost charts (BR95.2-BR95.4, BR98.1; the lazy `cost-charts` chunk): the model and agent
// donuts drawn from the /cost/summary answer the page already has (no new request) and the
// daily line from one /cost/daily request of the same scope and period, asked again when they
// change. The empty states replace the charts; a failed daily request shows "불러오지 못함"
// with [다시 시도] in the line's place only.
// U41 (BR414.1, BR414.2, NFR3.416; nfr-design/performance-design.md section 2): three named
// exports, one per lazy place (LazyCostCharts.tsx), instead of one container:
//   ModelDonutView / AgentDonutView - the chart view inside the page's share container (its frame,
//     h2 and TableViewToggle are the entry's, CostPage.tsx): one donut with no title of its own,
//     or the state text the daily answer refines (unpriced-only and the rare summary / daily
//     mismatch); both read the daily answer with the one request key, so it is asked once;
//   DailyCostCard - the whole daily cost container: frame, h2, TableViewToggle (only once the
//     daily answer is there), the line or the daily table in one place, and the daily request.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback, useId, useState } from 'react';
import type { CostLevel, CostPeriod, CostSummary } from '../../../shared/contracts/index.ts';
import { useT } from '../../app-shell/messages.ts';
import { TableViewToggle } from '../../app-shell/visual/index.ts';
import { fetchCostDaily, summaryQueryString } from '../api.ts';
import type { ShareSide } from '../share-colors.ts';
import { costChartState, type CostChartState } from './cost-chart-state.ts';
import { CostShareDonut } from './CostShareDonut.tsx';
import { DailyCostLine, DailyTable } from './DailyCostLine.tsx';
import { ChartMessages } from './messages.ts';
import { useChartRequest } from './use-chart-request.ts';

export interface CostChartsProps {
  readonly summary: CostSummary;
  readonly level: CostLevel;
  readonly scopeKey?: string | undefined;
  readonly period: CostPeriod;
}

function Failed(props: { testId: string; onRetry(): void }) {
  const t = useT();
  return (
    <SpaceBetween size="xs" direction="horizontal">
      <Box data-testid={props.testId}>{t('u5.charts.failed')}</Box>
      <Button onClick={props.onRetry}>{t('u5.charts.retry')}</Button>
    </SpaceBetween>
  );
}

/** One /cost/daily request per scope and dates (the same key in every view: one request). */
function useDaily({ level, scopeKey, period }: CostChartsProps) {
  const { from, to } = period;
  const queryText = summaryQueryString({ level, key: scopeKey, period: { from, to } });
  const load = useCallback(
    (signal: AbortSignal) => fetchCostDaily({ level, key: scopeKey, period: { from, to } }, signal),
    [level, scopeKey, from, to],
  );
  return useChartRequest(`u5:daily:${queryText}`, load);
}

/** The model view keeps the U13 test ids; the agent view's are its own (both are drawn). */
const stateId = (side: ShareSide, state: CostChartState): string =>
  side === 'model' ? `u5-charts-${state}` : `u5-chart-agent-${state}`;

const STATE_KEYS: Readonly<Record<'no-record' | 'zero', string>> = {
  'no-record': 'u5.empty.noClaude',
  zero: 'u5.empty.noneInPeriod',
};

function DonutView(props: CostChartsProps & { side: ShareSide }) {
  const t = useT();
  const { summary, side } = props;
  const daily = useDaily(props);
  const status = costChartState(summary, daily.value?.data ?? null);
  if (status.state === 'unpriced-only') {
    return (
      <Box data-testid={stateId(side, status.state)}>
        {t('u5.charts.unpricedOnly', { count: status.unknownCount })}
      </Box>
    );
  }
  if (status.state !== 'ok') {
    return <Box data-testid={stateId(side, status.state)}>{t(STATE_KEYS[status.state])}</Box>;
  }
  return (
    <CostShareDonut
      titleKey={side === 'model' ? 'u5.share.byModel' : 'u5.share.byAgent'}
      side={side}
      rows={side === 'model' ? summary.byModel : summary.byAgent}
      totalUsd={summary.totalUsd}
      testId={`u5-chart-${side}`}
    />
  );
}

/** The model share container's chart view (the chunk's words join the catalog first). */
export function ModelDonutView(props: CostChartsProps) {
  return (
    <ChartMessages>
      <DonutView {...props} side="model" />
    </ChartMessages>
  );
}

/** The agent share container's chart view. */
export function AgentDonutView(props: CostChartsProps) {
  return (
    <ChartMessages>
      <DonutView {...props} side="agent" />
    </ChartMessages>
  );
}

function DailyCard(props: CostChartsProps) {
  const t = useT();
  const region = useId();
  const daily = useDaily(props);
  const [showTable, setShowTable] = useState(false);
  const data = daily.failed ? null : (daily.value?.data ?? null);
  const title = t('u5.charts.daily');
  return (
    <div data-testid="u5-chart-daily-card">
      <Container
        header={
          <Header
            variant="h2"
            actions={
              data !== null && (
                <TableViewToggle
                  showTable={showTable}
                  onToggle={() => setShowTable((v) => !v)}
                  controls={region}
                />
              )
            }
          >
            {title}
          </Header>
        }
      >
        <div id={region}>
          {daily.failed ? (
            <Failed testId="u5-chart-daily-failed" onRetry={daily.reload} />
          ) : data === null ? (
            <Box aria-live="polite" data-testid="u5-chart-daily-loading">
              {t('u5.charts.loading')}
            </Box>
          ) : showTable ? (
            <DailyTable points={data.points} title={title} />
          ) : (
            <DailyCostLine daily={data} />
          )}
        </div>
      </Container>
    </div>
  );
}

/** The whole daily cost container. */
export function DailyCostCard(props: CostChartsProps) {
  return (
    <ChartMessages>
      <DailyCard {...props} />
    </ChartMessages>
  );
}
