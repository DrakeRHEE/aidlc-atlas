// Cost screen S-cost (W24; BR41.1-BR41.5, US3.3, US3.4): period and scope kept in the address,
// one /cost/summary request for the total with its estimate line, the totals table, the intent
// ranking and the model / agent share bars, the rounding differences and the footnotes. The
// two empty screens are told apart by hasCostEver (BR41.5). Every name is text only. U13
// (BR98.1) adds the chart row under the total: a lazy place (LazyCostCharts.tsx) whose chunk
// draws the two share donuts and the daily line; the tables and their test ids are unchanged.
// U38 (BR381.2): the title is the shared PageHeader (its description unchanged).
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback, useState } from 'react';
import type { CostLevel, CostPeriod, CostRow, CostSummary } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { followHandler, navigate, useLocationState } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { MetricCard, Skeleton } from '../app-shell/visual/index.ts';
import { useRequest } from '../u3-hierarchy-people/use-request.ts';
import { fetchCostSummaryQuery, summaryQueryString, type CostEnvelope } from './api.ts';
import { CostTable } from './CostTable.tsx';
import { EstimateAmount } from './EstimateAmount.tsx';
import { LazyCostCharts } from './LazyCostCharts.tsx';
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
      {/* U13 (BR98.1): the chart row in its own lazy chunk, above the tables. */}
      <LazyCostCharts
        summary={data}
        level={props.scope.level}
        scopeKey={props.scope.key}
        period={props.period}
      />
      <CostTable rows={data.rows} hrefOf={hrefOf} />
      {/* U37 (BR372.4): a nested page-level l stack, not a fragment - under React 19
          SpaceBetween keeps a fragment as one child, so its containers touched. */}
      {hasCost && (
        <SpaceBetween size="l">
          <Ranking
            rows={data.ranking}
            page={meta.page ?? { page: location.page, pageSize: 20, total: data.ranking.length }}
            onPage={(page) => go({ ...location, page })}
          />
          <ShareBars
            titleKey="u5.share.byModel"
            side="model"
            rows={data.byModel}
            diffUsd={data.roundingDiffUsd}
            testId="u5-share-model"
          />
          <ShareBars
            titleKey="u5.share.byAgent"
            side="agent"
            rows={data.byAgent}
            diffUsd={data.agentRoundingDiffUsd}
            testId="u5-share-agent"
          />
        </SpaceBetween>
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
