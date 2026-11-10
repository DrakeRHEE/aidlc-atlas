// U13 cost charts (BR95.2-BR95.4, BR98.1; the lazy `cost-charts` chunk): the model and agent
// donuts drawn from the /cost/summary answer the page already has (no new request) and the
// daily line from one /cost/daily request of the same scope and period, asked again when they
// change. The three empty states replace the charts; a failed daily request shows "불러오지
// 못함" with [다시 시도] in the line's place only. Loaded by CostPage with React.lazy.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback } from 'react';
import type { CostLevel, CostPeriod, CostSummary } from '../../../shared/contracts/index.ts';
import { useT } from '../../app-shell/messages.ts';
import { fetchCostDaily, summaryQueryString } from '../api.ts';
import { costChartState } from './cost-chart-state.ts';
import { CostShareDonut } from './CostShareDonut.tsx';
import { DailyCostLine } from './DailyCostLine.tsx';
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

/** The lazy chunk's root: the chart words join the catalog, then the charts draw. */
export default function CostChartsRoot(props: CostChartsProps) {
  return (
    <ChartMessages>
      <CostCharts {...props} />
    </ChartMessages>
  );
}

export function CostCharts({ summary, level, scopeKey, period }: CostChartsProps) {
  const t = useT();
  const { from, to } = period;
  const queryText = summaryQueryString({ level, key: scopeKey, period: { from, to } });
  // One request per scope and dates.
  const load = useCallback(
    (signal: AbortSignal) => fetchCostDaily({ level, key: scopeKey, period: { from, to } }, signal),
    [level, scopeKey, from, to],
  );
  const daily = useChartRequest(`u5:daily:${queryText}`, load);
  const status = costChartState(summary, daily.value?.data ?? null);
  return (
    <div data-testid="u5-charts">
      <Container>
        {status.state === 'no-record' ? (
          <Box data-testid="u5-charts-no-record">{t('u5.empty.noClaude')}</Box>
        ) : status.state === 'zero' ? (
          <Box data-testid="u5-charts-zero">{t('u5.empty.noneInPeriod')}</Box>
        ) : (
          <SpaceBetween size="l">
            {status.state === 'unpriced-only' ? (
              <Box data-testid="u5-charts-unpriced-only">
                {t('u5.charts.unpricedOnly', { count: status.unknownCount })}
              </Box>
            ) : (
              <ColumnLayout columns={2}>
                <CostShareDonut
                  titleKey="u5.share.byModel"
                  side="model"
                  rows={summary.byModel}
                  totalUsd={summary.totalUsd}
                  testId="u5-chart-model"
                />
                <CostShareDonut
                  titleKey="u5.share.byAgent"
                  side="agent"
                  rows={summary.byAgent}
                  totalUsd={summary.totalUsd}
                  testId="u5-chart-agent"
                />
              </ColumnLayout>
            )}
            {daily.failed ? (
              <Failed testId="u5-chart-daily-failed" onRetry={daily.reload} />
            ) : daily.value === null ? (
              <Box aria-live="polite" data-testid="u5-chart-daily-loading">
                {t('u5.charts.loading')}
              </Box>
            ) : (
              <DailyCostLine daily={daily.value.data} />
            )}
          </SpaceBetween>
        )}
      </Container>
    </div>
  );
}
