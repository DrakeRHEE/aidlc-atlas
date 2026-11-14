// Organization assignments S10-o (W13; BR16.3-BR16.5): unassigned projects with
// [Assign organization], and every saved assignment of the current mode - those whose project
// is not in the records read now are marked so and can be removed (they are never removed on
// their own, BR16.5).
// U38 (BR381.2): the title is the shared PageHeader with a one-line description.
import Button from '@cloudscape-design/components/button';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Table from '@cloudscape-design/components/table';
import { useCallback, useState } from 'react';
import { UNASSIGNED_ORG_KEY } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { followHandler } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { formatDateTime } from '../u1-walking-skeleton/format.ts';
import { fetchAssignments, fetchOrgProjects, removeAssignment } from './api.ts';
import { OrgChangeModal } from './OrgChangeModal.tsx';
import { orgSourceText } from './ProjectDetailPage.tsx';
import { ORG_ASSIGNMENTS_PATH, projectHref } from './paths.ts';
import { useRequest } from './use-request.ts';

export function OrgAssignmentsPage() {
  const t = useT();
  const { reportError, lang } = useShell();
  const loadUnassigned = useCallback(() => fetchOrgProjects(UNASSIGNED_ORG_KEY), []);
  // 404 = no unassigned project at all (the group exists only when it has projects).
  const unassigned = useRequest('unassigned', loadUnassigned);
  const loadAssignments = useCallback(() => fetchAssignments(), []);
  const assignments = useRequest('assignments', loadAssignments);
  const [target, setTarget] = useState<{ projectKey: string; name: string } | null>(null);
  const reload = (): void => {
    unassigned.reload();
    assignments.reload();
  };
  const projects = unassigned.notFound ? [] : (unassigned.stale?.data ?? []);
  const list = assignments.stale?.data ?? [];
  const dash = t('u1.dash');
  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u3.crumb.dashboard'), href: '/' },
        { text: t('u3.crumb.settings'), href: '/settings' },
        { text: t('u3.crumb.orgs'), href: ORG_ASSIGNMENTS_PATH },
      ]}
    >
      <SpaceBetween size="l">
        <PageHeader title={t('u3.orgs.title')} description={t('u3.orgs.description')} />
        <div data-testid="orgs-unassigned">
          <Table
            variant="container"
            trackBy="projectKey"
            items={[...projects]}
            loading={unassigned.loading && unassigned.stale === null && !unassigned.notFound}
            loadingText={t('u3.loading')}
            header={<Header counter={`(${projects.length})`}>{t('u3.orgs.unassigned')}</Header>}
            // U46 (BR461.1, BR462.2): no unassigned project is good news (the ✓ tone).
            empty={
              <LazyEmptyState
                place="orgs.unassigned"
                fallback={t('u3.orgs.unassignedEmpty')}
                testId="orgs-unassigned-empty"
              />
            }
            columnDefinitions={[
              {
                id: 'name',
                header: t('u3.orgs.column.project'),
                isRowHeader: true,
                cell: (p) => (
                  <Link
                    href={projectHref(p.projectKey)}
                    onFollow={followHandler(projectHref(p.projectKey))}
                  >
                    {p.name}
                  </Link>
                ),
              },
              {
                id: 'reason',
                header: t('u3.orgs.column.reason'),
                cell: (p) => orgSourceText(t, p),
              },
              {
                id: 'actions',
                header: t('u3.orgs.column.actions'),
                cell: (p) => (
                  <Button
                    variant="inline-link"
                    onClick={() => setTarget({ projectKey: p.projectKey, name: p.name })}
                    data-testid="orgs-assign"
                  >
                    {t('u3.orgs.assign')}
                  </Button>
                ),
              },
            ]}
          />
        </div>
        <div data-testid="orgs-assignments">
          <Table
            variant="container"
            trackBy="projectKey"
            items={[...list]}
            header={<Header counter={`(${list.length})`}>{t('u3.orgs.assignments')}</Header>}
            // U46 (BR461.1): the empty-state kit, today's sentence as its title.
            empty={
              <LazyEmptyState
                place="orgs.assignments"
                fallback={t('u3.orgs.assignmentsEmpty')}
                testId="orgs-assignments-empty"
              />
            }
            columnDefinitions={[
              {
                id: 'project',
                header: t('u3.orgs.column.project'),
                isRowHeader: true,
                cell: (a) => a.projectKey,
              },
              { id: 'org', header: t('u3.orgs.column.org'), cell: (a) => a.orgName },
              {
                id: 'at',
                header: t('u3.orgs.column.assignedAt'),
                cell: (a) => formatDateTime(a.assignedAt, dash, lang),
              },
              {
                id: 'status',
                header: t('u3.orgs.column.status'),
                cell: (a) =>
                  a.inSnapshot ? (
                    <StatusIndicator type="success">{t('u3.orgs.inSnapshot')}</StatusIndicator>
                  ) : (
                    <span data-testid="orgs-not-in-snapshot">
                      <StatusIndicator type="warning">{t('u3.orgs.notInSnapshot')}</StatusIndicator>
                    </span>
                  ),
              },
              {
                id: 'actions',
                header: t('u3.orgs.column.actions'),
                cell: (a) => (
                  <Button
                    variant="inline-link"
                    onClick={() => removeAssignment(a.projectKey).then(reload, reportError)}
                    data-testid={a.inSnapshot ? 'orgs-revert' : 'orgs-remove'}
                  >
                    {a.inSnapshot ? t('u3.project.revert') : t('u3.orgs.remove')}
                  </Button>
                ),
              },
            ]}
          />
        </div>
      </SpaceBetween>
      <OrgChangeModal
        key={target?.projectKey ?? 'closed'}
        project={target}
        onDismiss={() => setTarget(null)}
        onSaved={() => {
          setTarget(null);
          reload();
        }}
      />
    </ShellLayout>
  );
}
