// Dashboard S1, the first screen (BR19.1-BR19.3, US2.1): the hero numbers, the one-line count
// summary and the organization list (unassigned last), with the "no records yet" guide. One
// request (/dashboard, NFR1.22). U12 (BR89.1): the hero slot and the onboarding card, which
// also replaces that guide. U18 (BR115.1, BR115.2): title, onboarding (same condition, above
// the metrics), hero, summary line, recent decisions beside the organization table (stacked on
// narrow screens), then the folded detailed numbers - the six earlier count cards and the
// filled slot cards moved into DetailedNumbers.tsx, so cost and decision numbers appear
// exactly once on the first screen.
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback } from 'react';
import type { DashboardCounts, OrgSummary } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { Skeleton } from '../app-shell/visual/index.ts';
import { useU2State } from '../u2-ingestion/store.ts';
import { fetchDashboard } from './api.ts';
import { DetailedNumbers } from './DetailedNumbers.tsx';
import { OnboardingCard } from './OnboardingCard.tsx';
import { orgExplorerHref } from './paths.ts';
import { NumberSlot } from './slots.tsx';
import { SummaryLine } from './SummaryLine.tsx';
import { useRequest } from './use-request.ts';

/** U14: one skeleton per card place while the counts load. */
const cardsOfLoading = ['orgs', 'projects', 'spaces', 'intents', 'in-flight', 'unassigned'];

function OrgTable({ orgs }: { orgs: readonly OrgSummary[] }) {
  const t = useT();
  return (
    <div data-testid="dashboard-org-table">
      <Table
        variant="container"
        trackBy="orgKey"
        items={[...orgs]}
        header={<Header counter={`(${orgs.length})`}>{t('u3.dashboard.orgs.header')}</Header>}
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
          {
            id: 'projects',
            header: t('u3.dashboard.orgs.column.projects'),
            cell: (o) => o.projectCount,
          },
          {
            id: 'intents',
            header: t('u3.dashboard.orgs.column.intents'),
            cell: (o) => o.intentCount,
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
 * U18 BR115.1 layout: title, the onboarding card when BR89.2 holds (above the metrics), the
 * hero numbers (slot dashboard.hero), the one-line count summary, recent decisions beside the
 * organization table (stacked on narrow screens), then the folded detailed numbers (BR116).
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
          <Header variant="h1">{t('u3.dashboard.title')}</Header>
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
              <Onboarding data={data} empty={false} />
              <NumberSlot id="dashboard.hero" />
              <SummaryLine data={data} />
              {/* Side by side on wide screens, stacked below 900 px (BR115.1). */}
              <ColumnLayout columns={2} minColumnWidth={450}>
                <NumberSlot id="dashboard.recentDecisions" />
                <OrgTable orgs={data.orgs} />
              </ColumnLayout>
              <DetailedNumbers data={data} />
            </>
          )}
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
