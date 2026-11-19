// Dashboard S1, the first screen (BR19.1-BR19.3, US2.1): the hero numbers, the one-line count
// summary and the organization list (unassigned last), with the "no records yet" guide. One
// request (/dashboard, NFR1.22). U12 (BR89.1): the hero slot and the onboarding card, which
// also replaces that guide. U18 (BR115.1, BR115.2): title, onboarding (same condition, above
// the metrics), hero, summary line, recent decisions beside the organization table (stacked on
// narrow screens), then the folded detailed numbers - the six earlier count cards and the
// filled slot cards moved into DetailedNumbers.tsx, so cost and decision numbers appear
// exactly once on the first screen.
// U24 (BR225.1-BR225.3, C42): the lead sentence place (dashboard.lead) right under the title,
// and the grid's right column is the dashboard.right-column card list followed by the same
// organization table, moved there unchanged (FD review R-07). The content is at most 1440 px
// wide (ShellLayout maxContentWidth, the dashboard only). Nothing of U18 is rebuilt - places
// only move; the value parts come through registered slots (this folder never imports them).
// U38 (BR381.1, BR381.2): the 1440 px width is now the shell's default for every screen, so the
// dashboard passes none of its own; the title is the shared PageHeader with a one-line
// description.
// U39 (BR393.1-BR393.6): title, lead area, onboarding, hero, the folded detailed numbers right
// under the hero, then two 8:4 grid rows - recent decisions | assurance, the organization list |
// savings (stacked below the grid's 912 px s breakpoint, top edges aligned, nothing stretched).
// The summary line is gone; its "조직 탐색 →" link heads the organization list. The right column
// card list is split into the two U10 places dashboard.assurance and dashboard.savings.
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Grid, { type GridProps } from '@cloudscape-design/components/grid';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback } from 'react';
import type { DashboardCounts, OrgSummary } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { followHandler } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { NumberCell, NumberHeader, Skeleton } from '../app-shell/visual/index.ts';
import { scopeHref } from '../u1-walking-skeleton/scope.ts';
import { useU2State } from '../u2-ingestion/store.ts';
import { fetchDashboard } from './api.ts';
import { DetailedNumbers } from './DetailedNumbers.tsx';
import { OnboardingCard } from './OnboardingCard.tsx';
import { orgExplorerHref } from './paths.ts';
import { NumberSlot } from './slots.tsx';
import { useRequest } from './use-request.ts';

/** U14: one skeleton per card place while the counts load. */
const cardsOfLoading = ['orgs', 'projects', 'spaces', 'intents', 'in-flight', 'unassigned'];

/** U39 (BR393.4): 8 of 12 columns and 4 of 12 from the grid's s breakpoint, full width below. */
export const DASHBOARD_ROW: readonly GridProps.ElementDefinition[] = [
  { colspan: { default: 12, s: 8 } },
  { colspan: { default: 12, s: 4 } },
];

function OrgTable({ orgs }: { orgs: readonly OrgSummary[] }) {
  const t = useT();
  const explore = scopeHref({});
  return (
    <div data-testid="dashboard-org-table">
      <Table
        variant="container"
        trackBy="orgKey"
        items={[...orgs]}
        header={
          <Header
            counter={`(${orgs.length})`}
            actions={
              // U39 (BR393.2): the summary line's explore link, same target and wording.
              <Link
                href={explore}
                onFollow={followHandler(explore)}
                data-testid="dashboard-org-explore"
              >
                {t('u3.dashboard.orgs.explore')}
              </Link>
            }
          >
            {t('u3.dashboard.orgs.header')}
          </Header>
        }
        columnDefinitions={[
          {
            id: 'name',
            header: t('u3.dashboard.orgs.column.name'),
            isRowHeader: true,
            cell: (o) => (
              <Link
                href={orgExplorerHref(o.orgKey)}
                onFollow={followHandler(orgExplorerHref(o.orgKey))}
                data-testid="dashboard-org-link"
              >
                {o.isUnassigned ? t('u3.unassigned') : o.displayName}
              </Link>
            ),
          },
          // U38 (BR384.2): the two counts are end-aligned number cells.
          {
            id: 'projects',
            header: <NumberHeader>{t('u3.dashboard.orgs.column.projects')}</NumberHeader>,
            cell: (o) => <NumberCell>{o.projectCount}</NumberCell>,
          },
          {
            id: 'intents',
            header: <NumberHeader>{t('u3.dashboard.orgs.column.intents')}</NumberHeader>,
            cell: (o) => <NumberCell>{o.intentCount}</NumberCell>,
          },
        ]}
      />
    </div>
  );
}

/** U12 BR89.2 inputs the shell already holds: the data mode and the registered sources. */
function Onboarding({ data, empty }: { data: DashboardCounts; empty: boolean }) {
  const { statusMeta } = useShell();
  const u2 = useU2State();
  return (
    <OnboardingCard
      dataMode={statusMeta?.dataMode === 'real' ? 'real' : 'demo'}
      sourceCount={u2.sources === null ? null : u2.sources.length}
      intentCount={data.intentCount}
      empty={empty}
    />
  );
}

/**
 * U18 BR115.1 layout, rearranged by U24 (BR225.1) and U39 (BR393.1): title, the lead sentence
 * (slot dashboard.lead) and the anomaly count, the onboarding card when BR89.2 holds (above the
 * metrics), the hero numbers (slot dashboard.hero), the folded detailed numbers (BR116), then
 * [recent decisions | assurance] and [organization table | savings] (8:4, stacked below 912 px).
 * With no records at all (BR19.3) the onboarding card replaces the earlier "no records" guide
 * and nothing else is drawn (no hero request). The page itself waits for /dashboard only; the
 * hero slot loads on its own (NFR1.24).
 */
export function DashboardPage() {
  const t = useT();
  const load = useCallback(() => fetchDashboard(), []);
  const request = useRequest('dashboard', load);
  const data = request.stale?.data ?? null;
  const empty = data !== null && data.intentCount === 0 && data.projectCount === 0;
  return (
    <ShellLayout breadcrumbs={[{ text: t('u3.crumb.dashboard'), href: '/' }]}>
      <div data-testid="dashboard" aria-busy={request.loading}>
        <SpaceBetween size="l">
          <PageHeader title={t('u3.dashboard.title')} description={t('u3.dashboard.description')} />
          {data === null ? (
            // U14 (BR103.2): the card places while /dashboard loads.
            <div data-testid="dashboard-loading">
              <ColumnLayout columns={4} minColumnWidth={160}>
                {cardsOfLoading.map((id) => (
                  <Container key={id}>
                    <Skeleton shape="card" busyLabel={t('u3.loading')} />
                  </Container>
                ))}
              </ColumnLayout>
            </div>
          ) : empty ? (
            <Onboarding data={data} empty />
          ) : (
            <>
              {/* U24 (BR225.1): the lead sentence first; it loads on its own (NFR1.241). */}
              <NumberSlot id="dashboard.lead" />
              {/* U44 (C59, BR446.1): the org briefing line between the lead and the count. */}
              <NumberSlot id="dashboard.org-briefing" />
              {/* U32 (C59): the organization's anomaly count right under the lead sentence. */}
              <NumberSlot id="dashboard.lead-anomalies" />
              <Onboarding data={data} empty={false} />
              {/* U39 (BR393.6): the hero, the folded numbers and the two rows are always drawn,
                  20 px apart (one SpaceBetween item each, so no two containers touch). */}
              <SpaceBetween size="l">
                <NumberSlot id="dashboard.hero" />
                {/* U39 (BR393.3): right under the hero, folded. */}
                <DetailedNumbers data={data} />
                {/* U39 (BR393.4): two 8:4 rows, left first in the DOM and on the screen. */}
                <div data-testid="dashboard-row-decisions">
                  <Grid gridDefinition={DASHBOARD_ROW}>
                    <NumberSlot id="dashboard.recentDecisions" />
                    <NumberSlot id="dashboard.assurance" />
                  </Grid>
                </div>
                <div data-testid="dashboard-row-orgs">
                  <Grid gridDefinition={DASHBOARD_ROW}>
                    <OrgTable orgs={data.orgs} />
                    <NumberSlot id="dashboard.savings" />
                  </Grid>
                </div>
                {/* U43 (C59): the team status cards, last on the dashboard. */}
                <NumberSlot id="dashboard.team-status" />
              </SpaceBetween>
            </>
          )}
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
