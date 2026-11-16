// Cost screen S-cost (W24; BR41.1-BR41.5, US3.3, US3.4): period and scope kept in the address,
// one /cost/summary request for the total with its estimate line, the totals table, the intent
// ranking and the model / agent share bars, the rounding differences and the footnotes. The
// two empty screens are told apart by hasCostEver (BR41.5). Every name is text only. U13
// (BR98.1) adds the chart row under the total: a lazy place (LazyCostCharts.tsx) whose chunk
// draws the two share donuts and the daily line; the tables and their test ids are unchanged.
// U38 (BR381.2): the title is the shared PageHeader (its description unchanged).
// U41 (BR414.1, BR416.1; AC9.8.2): from the summary alone (cost-view.ts costShell) the screen
// draws either one state box (no record, or no cost in the period - the earlier sentences and
// test ids) or the three chart containers: "모델별 비중" and "에이전트별 비중" side by side from
// the s breakpoint (stacked below), each with its h2 and TableViewToggle - the donut is the lazy
// chunk's, the share table (ShareBars) is here, so it is reachable while the chunk loads, fails
// or the period has unpriced costs only - and "일별 비용" in full width, all of it in the chunk.
// The share tables under the ranking are gone (they are the containers' table views).
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import Grid from '@cloudscape-design/components/grid';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback, useId, useState } from 'react';
import type { CostLevel, CostPeriod, CostRow, CostSummary } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { followHandler, navigate, useLocationState } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { MetricCard, Skeleton, TableViewToggle } from '../app-shell/visual/index.ts';
import { useRequest } from '../u3-hierarchy-people/use-request.ts';
import { fetchCostSummaryQuery, summaryQueryString, type CostEnvelope } from './api.ts';
import { costShell } from './cost-view.ts';
import { CostTable } from './CostTable.tsx';
import { EstimateAmount } from './EstimateAmount.tsx';
import { LazyCostCharts, type LazyCostChartsProps } from './LazyCostCharts.tsx';
import type { ShareSide } from './share-colors.ts';
import { choiceRange, estimateLine, estimateNotes, type PeriodChoice } from './format.ts';
import {
  costPath,
  COST_PATH,
  intentHref,
  readCostLocation,
  scopeOf,
  type CostLocation,
} from './paths.ts';
import { PeriodPicker } from './PeriodPicker.tsx';
import { Ranking } from './Ranking.tsx';
import { ScopePicker, useScopeLists, type ScopeValue } from './ScopePicker.tsx';
import { ShareBars } from './ShareBars.tsx';

const browserTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * "합계" as the card label, still the h2 the total's container header was (the chart and table
 * headings below are h2 / h3; axe heading-order).
 */
function TotalLabel() {
  const t = useT();
  return (
    <Box variant="awsui-key-label" tagOverride="h2" margin="n">
      {t('u5.total.label')}
    </Box>
  );
}

/**
 * U14 (BR103.1): the total is the shared card - "합계" / the amount / the estimate line, with
 * the notes and empty-period texts under it; the earlier test ids stay. The total of a period
 * with no Claude Code cost ever keeps its message in the number's place.
 */
function Total({ data }: { data: CostSummary }) {
  const t = useT();
  const nothing = data.includedIntentCount === 0;
  const notes = estimateNotes(t, data).map((note) => (
    <Box key={note} variant="small" data-testid="u5-estimate-note">
      {note}
    </Box>
  ));
  if (nothing && !data.hasCostEver) {
    return (
      <Container>
        <MetricCard
          label={<TotalLabel />}
          value={
            <Box variant="h3" tagOverride="span" data-testid="u5-empty-no-claude">
              {t('u5.empty.noClaude')}
            </Box>
          }
          secondary={estimateLine(t, data)}
          testids={{ secondary: 'u5-estimate-line' }}
        >
          {notes}
        </MetricCard>
      </Container>
    );
  }
  return (
    <Container>
      <MetricCard
        label={<TotalLabel />}
        value={<EstimateAmount usd={data.totalUsd} testId="u5-total" />}
        secondary={estimateLine(t, data)}
        testids={{ secondary: 'u5-estimate-line' }}
      >
        {nothing && (
          <Box variant="h3" data-testid="u5-empty-period">
            {t('u5.empty.noneInPeriod')}
          </Box>
        )}
        {nothing && <Box>{t('u5.empty.changePeriod')}</Box>}
        {notes}
      </MetricCard>
    </Container>
  );
}

/** A picked scope without any intent yet: '$0.00*' and why (review R-01). */
function EmptyScope() {
  const t = useT();
  return (
    <Container>
      <MetricCard
        label={<TotalLabel />}
        value={<EstimateAmount usd="0.00" testId="u5-total" />}
        secondary={
          <Box variant="h3" tagOverride="span" data-testid="u5-empty-scope">
            {t('u5.empty.noIntents')}
          </Box>
        }
      />
    </Container>
  );
}

/** U14 (BR103.2): the total's place while /cost/summary loads. */
function TotalSkeleton() {
  const t = useT();
  return (
    <Container>
      <Skeleton shape="card" busyLabel={t('u5.loading')} />
    </Container>
  );
}

function Footnotes({ unreadable }: { unreadable: number }) {
  const t = useT();
  return (
    <div data-testid="u5-footnotes">
      <Box variant="small" display="block">
        {t('u5.footnote.stageEnd')}
      </Box>
      <Box variant="small" display="block">
        {t('u5.footnote.lastCompletion')}
      </Box>
      {unreadable > 0 && (
        <Box variant="small" display="block" data-testid="u5-unreadable">
          {t('u5.footnote.unreadable', { count: unreadable })}
        </Box>
      )}
    </div>
  );
}

/** U41: what every lazy chart place gets (the summary, its scope and dates). */
type ChartScope = Omit<LazyCostChartsProps, 'view' | 'load'>;

/** U41 (BR414.1): one share container - the donut (lazy) or the share table (here). */
export function ShareCard({ side, ...chart }: ChartScope & { side: ShareSide }) {
  const { summary } = chart;
  const t = useT();
  const region = useId();
  const [showTable, setShowTable] = useState(false);
  const model = side === 'model';
  const titleKey = model ? 'u5.share.byModel' : 'u5.share.byAgent';
  const testId = model ? 'u5-share-model' : 'u5-share-agent';
  return (
    <div data-testid={`${testId}-card`}>
      <Container
        header={
          <Header
            variant="h2"
            actions={
              <TableViewToggle
                showTable={showTable}
                onToggle={() => setShowTable((v) => !v)}
                controls={region}
              />
            }
          >
            {t(titleKey)}
          </Header>
        }
      >
        <div id={region}>
          {showTable ? (
            <ShareBars
              titleKey={titleKey}
              side={side}
              rows={model ? summary.byModel : summary.byAgent}
              diffUsd={model ? summary.roundingDiffUsd : summary.agentRoundingDiffUsd}
              testId={testId}
            />
          ) : (
            <LazyCostCharts view={side} {...chart} />
          )}
        </div>
      </Container>
    </div>
  );
}

const HALF = { colspan: { default: 12, s: 6 } };

/** U41 (BR414.1): the state box, or the two share containers and the daily cost container. */
function Charts(props: ChartScope) {
  const t = useT();
  const shell = costShell(props.summary);
  if (shell !== 'containers') {
    return (
      <div data-testid="u5-charts">
        <Container>
          <Box data-testid={`u5-charts-${shell}`}>
            {t(shell === 'no-record' ? 'u5.empty.noClaude' : 'u5.empty.noneInPeriod')}
          </Box>
        </Container>
      </div>
    );
  }
  return (
    <div data-testid="u5-charts">
      <SpaceBetween size="l">
        <Grid gridDefinition={[HALF, HALF]}>
          <ShareCard side="model" {...props} />
          <ShareCard side="agent" {...props} />
        </Grid>
        <LazyCostCharts view="daily" {...props} />
      </SpaceBetween>
    </div>
  );
}

function Body(props: {
  envelope: CostEnvelope<CostSummary>;
  location: CostLocation & { page: number };
  go(next: CostLocation): void;
  /** U13: the scope and dates of the summary, for the lazy charts. */
  scope: { level: CostLevel; key?: string };
  period: CostPeriod;
}) {
  const { data, meta } = props.envelope;
  const { location, go } = props;
  const keep = { period: location.period, from: location.from, to: location.to };
  const hrefOf = (row: CostRow): string | null => {
    switch (row.kind) {
      case 'org':
        return costPath({ ...keep, orgKey: row.key });
      case 'project':
        return costPath({ ...keep, orgKey: location.orgKey, projectKey: row.key });
      case 'space':
        return costPath({
          ...keep,
          orgKey: location.orgKey,
          projectKey: location.projectKey,
          spaceKey: row.key,
        });
      case 'intent':
        return intentHref(row.key);
      default:
        return null;
    }
  };
  const hasCost = data.includedIntentCount > 0;
  return (
    <SpaceBetween size="l">
      <Total data={data} />
      {/* U13 (BR98.1): the chart row above the tables; U41: three containers (BR414.1). */}
      <Charts
        summary={data}
        level={props.scope.level}
        scopeKey={props.scope.key}
        period={props.period}
      />
      <CostTable rows={data.rows} hrefOf={hrefOf} />
      {hasCost && (
        <Ranking
          rows={data.ranking}
          page={meta.page ?? { page: location.page, pageSize: 20, total: data.ranking.length }}
          totalUsd={data.totalUsd}
          onPage={(page) => go({ ...location, page })}
        />
      )}
      <Footnotes unreadable={meta.brokenCostFields + meta.nonMonotonicCostStages} />
    </SpaceBetween>
  );
}

export function CostPage() {
  const t = useT();
  const { params } = useLocationState();
  const location = readCostLocation(params);
  // The presets use the instant the screen opened, in the server's time zone (NFR8.5): the
  // last answer's meta.timeZone, this browser's until the first answer arrives.
  const [nowMs] = useState(() => Date.now());
  const [fallbackZone] = useState(browserTimeZone);
  const [seenZone, setSeenZone] = useState<string | null>(null);
  const timeZone = seenZone ?? fallbackZone;
  const custom: CostPeriod = { from: location.from ?? null, to: location.to ?? null };
  const period = choiceRange(location.period, custom, timeZone, nowMs);
  const scope = scopeOf(location);
  const query = summaryQueryString({ ...scope, period, page: location.page });
  // The request depends on the query string only, so one string means one request.
  const load = useCallback(
    () =>
      fetchCostSummaryQuery(query).then((answer) => {
        setSeenZone(answer.meta.timeZone);
        return answer;
      }),
    [query, setSeenZone],
  );
  const request = useRequest(`u5:summary:${query}`, load);
  const scopeValue: ScopeValue = {
    orgKey: location.orgKey,
    projectKey: location.projectKey,
    spaceKey: location.spaceKey,
  };
  const lists = useScopeLists(scopeValue);

  const go = (next: CostLocation): void => navigate(costPath(next));
  const onChoice = (choice: PeriodChoice): void =>
    go({
      ...location,
      period: choice,
      page: 1,
      ...(choice === 'custom'
        ? { from: period.from ?? undefined, to: period.to ?? undefined }
        : { from: undefined, to: undefined }),
    });
  const onScope = (value: ScopeValue): void =>
    go({ period: location.period, from: location.from, to: location.to, ...value, page: 1 });
  const envelope = request.stale as CostEnvelope<CostSummary> | null;
  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u5.crumb.dashboard'), href: '/' },
        { text: t('u5.crumb.cost'), href: COST_PATH },
      ]}
    >
      <div data-testid="u5-cost-page">
        <SpaceBetween size="l">
          <PageHeader title={t('u5.title')} description={t('u5.description')} />
          <Container>
            <SpaceBetween size="m">
              <PeriodPicker
                choice={location.period}
                period={period}
                timeZone={timeZone}
                onChoice={onChoice}
                onCustom={(p) =>
                  go({
                    ...location,
                    period: 'custom',
                    from: p.from ?? undefined,
                    to: p.to ?? undefined,
                    page: 1,
                  })
                }
              />
              <ScopePicker value={scopeValue} lists={lists} onChange={onScope} />
            </SpaceBetween>
          </Container>
          {request.notFound && lists.deepestListed === true ? (
            // A scope picked from the U3 lists that has no intents: the server cannot place
            // it (C11 knows intents only), so it is an empty scope, not a missing one.
            <EmptyScope />
          ) : request.notFound && lists.deepestListed === false ? (
            <Box data-testid="u5-not-found">
              {t('u5.notFound')}{' '}
              <Link href={COST_PATH} onFollow={followHandler(COST_PATH)}>
                {t('u5.notFound.back')}
              </Link>
            </Box>
          ) : request.notFound || envelope === null ? (
            <TotalSkeleton />
          ) : (
            <Body envelope={envelope} location={location} go={go} scope={scope} period={period} />
          )}
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
