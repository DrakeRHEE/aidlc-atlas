// Dashboard S1, the first screen (BR19.1-BR19.3, US2.1): summary cards (organizations,
// projects, teams, intents, in progress, unassigned + the C13 card slots), the organization
// list (unassigned last) and the "no records yet" guide. One request (/dashboard, NFR1.22).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback } from 'react';
import type { DashboardCounts, OrgSummary } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler, navigate } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { saveSettings } from '../u2-ingestion/api.ts';
import { useU2State } from '../u2-ingestion/store.ts';
import { scopeHref } from '../u1-walking-skeleton/scope.ts';
import { fetchDashboard } from './api.ts';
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
          <div data-testid={`dashboard-card-${card.id}`}>
            <Box variant="awsui-key-label">
              <Link
                href={card.href}
                onFollow={followHandler(card.href)}
                data-testid={`dashboard-card-${card.id}-link`}
              >
                {t(card.labelKey)}
              </Link>
            </Box>
            <Box variant="awsui-value-large" data-testid={`dashboard-card-${card.id}-value`}>
              {card.value}
            </Box>
          </div>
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

/** BR19.3: no records at all. In real mode without sources, U2's first-run guide comes first. */
function EmptyGuide() {
  const t = useT();
  const { statusMeta, refreshStatus } = useShell();
  const u2 = useU2State();
  const real = statusMeta?.dataMode === 'real';
  if (real && u2.sources !== null && u2.sources.length === 0) return null;
  return (
    <Box textAlign="center" padding="xxl" data-testid="dashboard-empty">
      <SpaceBetween size="m">
        <Box variant="h2">{t('u3.dashboard.empty')}</Box>
        <SpaceBetween direction="horizontal" size="s">
          <Button onClick={() => navigate('/settings')} data-testid="dashboard-empty-settings">
            {t('u3.dashboard.empty.settings')}
          </Button>
          {real && (
            <Button
              onClick={() => void saveSettings({ dataMode: 'demo' }).then(refreshStatus)}
              data-testid="dashboard-empty-demo"
            >
              {t('u3.dashboard.empty.demo')}
            </Button>
          )}
        </SpaceBetween>
      </SpaceBetween>
    </Box>
  );
}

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
            <Box data-testid="dashboard-loading">{t('u3.loading')}</Box>
          ) : empty ? (
            <EmptyGuide />
          ) : (
            <>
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
