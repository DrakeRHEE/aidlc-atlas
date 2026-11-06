// Dashboard S1, the first screen (BR19.1-BR19.3, US2.1): summary cards (organizations,
// projects, teams, intents, in progress, unassigned + the C13 card slots), the organization
// list (unassigned last) and the "no records yet" guide. One request (/dashboard, NFR1.22).
// U12 (BR89.1): the hero slot on top and the onboarding card, which also replaces that guide.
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
import { MetricCard, Skeleton } from '../app-shell/visual/index.ts';
import { useU2State } from '../u2-ingestion/store.ts';
import { scopeHref } from '../u1-walking-skeleton/scope.ts';
import { fetchDashboard } from './api.ts';
import { OnboardingCard } from './OnboardingCard.tsx';
import { intentsHref, orgExplorerHref, ORG_ASSIGNMENTS_PATH } from './paths.ts';
import { NumberSlot, useFilledSlots, type SlotId } from './slots.tsx';
import { useRequest } from './use-request.ts';

const CARD_SLOTS: readonly SlotId[] = [
  'dashboard.card.elapsed',
  'dashboard.card.decisions',
  'dashboard.card.cost',
];

interface Card {
  readonly id: string;
  readonly labelKey: string;
  readonly value: number;
  readonly href: string;
}

/** U14: one skeleton per earlier card while the counts load. */
const cardsOfLoading = ['orgs', 'projects', 'spaces', 'intents', 'in-flight', 'unassigned'];

/** BR19.2: where each card goes. */
function cardsOf(d: DashboardCounts): Card[] {
  const explore = scopeHref({});
  return [
    { id: 'orgs', labelKey: 'u3.dashboard.card.orgs', value: d.orgCount, href: explore },
    {
      id: 'projects',
      labelKey: 'u3.dashboard.card.projects',
      value: d.projectCount,
      href: explore,
    },
    { id: 'spaces', labelKey: 'u3.dashboard.card.spaces', value: d.spaceCount, href: explore },
    {
      id: 'intents',
      labelKey: 'u3.dashboard.card.intents',
      value: d.intentCount,
      href: intentsHref({}),
    },
    {
      id: 'in-flight',
      labelKey: 'u3.dashboard.card.inFlight',
      value: d.inFlightCount,
      href: intentsHref({ status: 'in-flight' }),
    },
    {
      id: 'unassigned',
      labelKey: 'u3.dashboard.card.unassigned',
      value: d.unassignedProjectCount,
      href: ORG_ASSIGNMENTS_PATH,
    },
  ];
}

function Cards({ data }: { data: DashboardCounts }) {
  const t = useT();
  const filled = useFilledSlots(CARD_SLOTS);
  return (
    <ColumnLayout columns={4} minColumnWidth={160}>
      {cardsOf(data).map((card) => (
        <Container key={card.id}>
          {/* U14 (BR103.1): the shared card; the earlier test ids stay on the same parts. */}
          <MetricCard
            label={t(card.labelKey)}
            value={card.value}
            href={card.href}
            onFollow={followHandler(card.href)}
            testids={{
              root: `dashboard-card-${card.id}`,
              link: `dashboard-card-${card.id}-link`,
              value: `dashboard-card-${card.id}-value`,
            }}
          />
        </Container>
      ))}
      {filled.map((id) => (
        <Container key={id}>
          <NumberSlot id={id} />
        </Container>
      ))}
    </ColumnLayout>
  );
}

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
 * U12 BR89.1 layout: title, the hero numbers (slot dashboard.hero), the onboarding card when
 * BR89.2 holds, then the earlier cards, recent decisions and organization table unchanged.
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
              <NumberSlot id="dashboard.hero" />
              <Onboarding data={data} empty={false} />
              <Cards data={data} />
              <NumberSlot id="dashboard.recentDecisions" />
              <OrgTable orgs={data.orgs} />
            </>
          )}
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
