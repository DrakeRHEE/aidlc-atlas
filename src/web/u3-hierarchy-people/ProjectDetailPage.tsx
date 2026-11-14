// Project detail S2-p (BR20.1, BR20.2, US2.4): organization and mapping source as text
// (NFR7.7), [Change organization] and, for administrator assignments, [Revert to automatic];
// repositories, sources, harnesses; then the team list, or the only team's summary, or
// "no teams yet". C13 slots: elapsed, cost, plugins, versions; U7 adds the header badges.
// U38 (BR381.2, BR384.2): the h1 and its actions move out of the overview container into the
// shared PageHeader; the team table's intent count is a number cell.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback, useState } from 'react';
import {
  UNASSIGNED_ORG_KEY,
  type ProjectDetail,
  type SpaceSummary,
  type UnassignedReason,
} from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { followHandler, routeParam, useLocationState } from '../app-shell/router.ts';
import { ShellLayout, type Crumb } from '../app-shell/ShellLayout.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { NumberCell, NumberHeader } from '../app-shell/visual/index.ts';
import { fetchProject, fetchSpace, removeAssignment } from './api.ts';
import { useTitleTarget } from '../app-shell/document-title.tsx';
import { useIntentColumns } from './IntentTable.tsx';
import { OrgChangeModal } from './OrgChangeModal.tsx';
import { orgExplorerHref, spaceHref } from './paths.ts';
import { useIntentProgress } from './ProgressCell.tsx';
import { NumberSlot, useFilledSlots, type SlotId } from './slots.tsx';
import { useRequest } from './use-request.ts';

const NO_INTENTS: readonly never[] = [];

const SUMMARY_SLOTS: readonly SlotId[] = [
  'project.summary.elapsed',
  'project.summary.cost',
  'project.summary.pluginsEnabled',
  'project.summary.versions',
];

/** BR20.1 mapping-source text. */
export function orgSourceText(
  t: Translate,
  p: Pick<ProjectDetail, 'orgSource' | 'orgKey'> & {
    readonly unassignedReason?: UnassignedReason | null;
  },
): string {
  if (p.orgSource === 'admin') return t('u3.orgSource.admin');
  if (p.orgKey === UNASSIGNED_ORG_KEY) {
    return t(`u3.orgSource.unassigned.${p.unassignedReason ?? 'no-remote'}`);
  }
  return t('u3.orgSource.auto');
}

/** BR20.2: the only team's header, its first five intents and [View team details]. */
function SpaceSummaryBox({ space }: { space: SpaceSummary }) {
  const t = useT();
  const load = useCallback(() => fetchSpace(space.spaceKey, 1), [space.spaceKey]);
  const request = useRequest(`space-summary:${space.spaceKey}`, load);
  const intents = request.value?.data.intents.slice(0, 5) ?? NO_INTENTS;
  // U14 (BR101.1): the completed rows' progress (C29).
  const progress = useIntentProgress(intents);
  const columns = useIntentColumns(['space.intentList.elapsed', 'space.intentList.cost'], {
    context: false,
    progress,
  });
  const href = spaceHref(space.spaceKey);
  return (
    <div data-testid="project-space-summary">
      <Table
        variant="container"
        trackBy="intentKey"
        items={[...intents]}
        loading={request.loading}
        loadingText={t('u3.loading')}
        columnDefinitions={columns}
        // U46 (BR461.1): the team detail's own place (U28 space.intents), the same sentence.
        empty={
          <LazyEmptyState
            place="space.intents"
            fallback={t('u3.space.empty')}
            testId="project-space-summary-empty"
          />
        }
        header={
          <Header
            counter={`(${space.intentCount})`}
            actions={
              <Link
                href={href}
                onFollow={followHandler(href)}
                data-testid="project-space-detail-link"
              >
                {t('u3.project.spaceDetail')}
              </Link>
            }
          >
            {space.name}
          </Header>
        }
      />
    </div>
  );
}

function Spaces({ spaces }: { spaces: readonly SpaceSummary[] }) {
  const t = useT();
  if (spaces.length === 0) {
    return (
      <Container header={<Header variant="h2">{t('u3.project.spaces')}</Header>}>
        {/* U46 (BR461.1): the empty-state kit, today's sentence as its title. */}
        <LazyEmptyState
          place="project.noSpaces"
          fallback={t('u3.project.noSpaces')}
          testId="project-no-spaces"
        />
      </Container>
    );
  }
  if (spaces.length === 1 && spaces[0]) return <SpaceSummaryBox space={spaces[0]} />;
  return (
    <div data-testid="project-space-table">
      <Table
        variant="container"
        trackBy="spaceKey"
        items={[...spaces]}
        header={<Header counter={`(${spaces.length})`}>{t('u3.project.spaces')}</Header>}
        columnDefinitions={[
          {
            id: 'name',
            header: t('u3.project.column.space'),
            isRowHeader: true,
            cell: (s) => (
              <Link
                href={spaceHref(s.spaceKey)}
                onFollow={followHandler(spaceHref(s.spaceKey))}
                data-testid="project-space-link"
              >
                {s.name}
              </Link>
            ),
          },
          {
            id: 'intents',
            header: <NumberHeader>{t('u3.project.column.intents')}</NumberHeader>,
            cell: (s) => <NumberCell>{s.intentCount}</NumberCell>,
          },
        ]}
      />
    </div>
  );
}

/**
 * U38 (BR381.2, functional-spec.md section 3): the project's page head - the shared PageHeader
 * h1 with its description and the two actions, outside the overview container - with the U7
 * header badges place right under the h1, as before.
 */
function ProjectHead(props: {
  project: ProjectDetail;
  onChange: () => void;
  onRevert: () => void;
}) {
  const t = useT();
  const { project } = props;
  return (
    <div>
      <PageHeader
        title={project.name}
        description={t('u3.project.description')}
        actions={
          <SpaceBetween direction="horizontal" size="xs">
            {project.orgSource === 'admin' && (
              <Button onClick={props.onRevert} data-testid="project-revert-org">
                {t('u3.project.revert')}
              </Button>
            )}
            <Button onClick={props.onChange} data-testid="project-change-org">
              {t('u3.project.changeOrg')}
            </Button>
          </SpaceBetween>
        }
      />
      {/* U7 (C13, BR58.2): header badges; the slot draws nothing when no unit fills it. */}
      <NumberSlot
        id="project.header.badges"
        context={{
          projectKey: project.projectKey,
          sourceIds: project.sources.map((s) => s.sourceId).join(','),
        }}
      />
    </div>
  );
}

function Overview(props: { project: ProjectDetail }) {
  const t = useT();
  const { project } = props;
  const filled = useFilledSlots(SUMMARY_SLOTS);
  const orgHref = orgExplorerHref(project.orgKey);
  const orgLabel = project.orgKey === UNASSIGNED_ORG_KEY ? t('u3.unassigned') : project.orgName;
  return (
    <Container>
      <KeyValuePairs
        columns={3}
        items={[
          {
            label: t('u3.project.org'),
            value: (
              <Link href={orgHref} onFollow={followHandler(orgHref)} data-testid="project-org-link">
                {orgLabel}
              </Link>
            ),
          },
          {
            label: t('u3.project.orgSource'),
            value: <span data-testid="project-org-source">{orgSourceText(t, project)}</span>,
          },
          {
            label: t('u3.project.repositories'),
            value:
              project.repositories.length === 0 ? (
                <span data-testid="project-no-repositories">{t('u3.project.noRepositories')}</span>
              ) : (
                <ul data-testid="project-repositories">
                  {project.repositories.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              ),
          },
          {
            label: t('u3.project.sources'),
            value: (
              <ul data-testid="project-sources">
                {project.sources.map((s) => (
                  <li key={s.sourceId}>
                    {s.sourceId} — {t(`u3.project.source.${s.role}`)}
                  </li>
                ))}
              </ul>
            ),
          },
          { label: t('u3.project.harnesses'), value: project.harnesses.join(', ') },
          { label: t('u3.project.intentCount'), value: project.intentCount },
        ]}
      />
      {filled.map((id) => (
        <NumberSlot key={id} id={id} context={{ projectKey: project.projectKey }} />
      ))}
    </Container>
  );
}

export function ProjectDetailPage() {
  const t = useT();
  const { reportError } = useShell();
  const { pathname } = useLocationState();
  const projectKey = routeParam(pathname, 1);
  const load = useCallback(() => fetchProject(projectKey ?? ''), [projectKey]);
  const request = useRequest(projectKey === null ? null : `project:${projectKey}`, load);
  const [changing, setChanging] = useState(false);
  const project = request.value?.data ?? null;
  // U14 (BR99.2): the project name in the document title.
  useTitleTarget(request.notFound ? null : (project?.name ?? null));
  const crumbs: Crumb[] = [{ text: t('u3.crumb.dashboard'), href: '/' }];
  if (project) {
    const orgText = project.orgKey === UNASSIGNED_ORG_KEY ? t('u3.unassigned') : project.orgName;
    crumbs.push({ text: orgText, href: orgExplorerHref(project.orgKey) });
    crumbs.push({ text: project.name, href: pathname });
  }
  const revert = (): void => {
    if (!project) return;
    removeAssignment(project.projectKey).then(request.reload, reportError);
  };
  return (
    <ShellLayout breadcrumbs={crumbs}>
      <div data-testid="project-detail">
        {request.notFound || projectKey === null ? (
          <Box data-testid="u3-not-found">{t('u3.notFound')}</Box>
        ) : project === null ? (
          <Box>{t('u3.loading')}</Box>
        ) : (
          <SpaceBetween size="l">
            <ProjectHead project={project} onChange={() => setChanging(true)} onRevert={revert} />
            <Overview project={project} />
            <Spaces spaces={project.spaces} />
          </SpaceBetween>
        )}
      </div>
      <OrgChangeModal
        key={changing ? 'open' : 'closed'}
        project={changing && project ? project : null}
        onDismiss={() => setChanging(false)}
        onSaved={() => {
          setChanging(false);
          request.reload();
        }}
      />
    </ShellLayout>
  );
}
