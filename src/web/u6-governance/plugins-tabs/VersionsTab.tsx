// Versions tab (W28; BR48.2, BR48.3, C19-2, C19-3): '버전 · 하니스 · 프로젝트 수' rows, each opening
// (Enter / Space) to its projects with name, organization and '최신보다 낮음 (최신 x.y.z)'.
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback } from 'react';
import type { VersionGroup } from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../../app-shell/messages.ts';
import { EmptyCell } from '../../app-shell/visual/index.ts';
import { followHandler } from '../../app-shell/router.ts';
import { useRequest } from '../../u3-hierarchy-people/use-request.ts';
import { fetchVersionSummary } from '../api.ts';
import { harnessLabel, versionText } from '../format.ts';
import { projectHref } from '../paths.ts';

function GroupRow({ group }: { group: VersionGroup }) {
  const t = useT();
  const row = t('u6.versions.row', {
    version: versionText(t, group.frameworkVersion),
    harness: harnessLabel(t, group.harness),
    count: group.projectCount,
  });
  const older =
    group.isOlder && group.newestVersion
      ? t('u6.version.older', { newest: group.newestVersion })
      : null;
  return (
    <ExpandableSection
      headerText={older ? `${row} — ${older}` : row}
      data-testid="u6-version-group"
    >
      <Table
        variant="embedded"
        items={[...group.projects]}
        trackBy="projectKey"
        columnDefinitions={[
          {
            id: 'project',
            header: t('u6.versions.col.project'),
            isRowHeader: true,
            cell: (p) => (
              <Link
                href={projectHref(p.projectKey)}
                onFollow={followHandler(projectHref(p.projectKey))}
              >
                {p.label}
              </Link>
            ),
          },
          { id: 'org', header: t('u6.versions.col.org'), cell: (p) => p.orgName },
          {
            id: 'state',
            header: t('u6.versions.col.state'),
            cell: (p) =>
              p.isOlder && group.newestVersion ? (
                <span data-testid="u6-version-older">
                  {t('u6.version.older', { newest: group.newestVersion })}
                </span>
              ) : group.frameworkVersion !== null &&
                group.newestVersion === group.frameworkVersion ? (
                t('u6.version.latest')
              ) : (
                // U38 (BR384.3): no state to say is the one empty mark.
                <EmptyCell />
              ),
          },
        ]}
      />
    </ExpandableSection>
  );
}

export function VersionsTab() {
  const t = useT();
  const load = useCallback(() => fetchVersionSummary(), []);
  const groups = useRequest('u6:versions', load);
  const answer = groups.value ?? groups.stale;
  if (!answer) return <Box data-testid="u6-versions-loading">{t('u6.loading')}</Box>;
  return (
    <Container header={<Header variant="h2">{t('u6.versions.title')}</Header>}>
      <div data-testid="u6-versions">
        {answer.data.length === 0 ? (
          // U46 (BR461.1): the empty-state kit, today's sentence as its title.
          <LazyEmptyState
            place="governance.versions"
            fallback={t('u6.versions.empty')}
            testId="u6-versions-empty"
          />
        ) : (
          <SpaceBetween size="xs">
            {answer.data.map((g) => (
              <GroupRow key={`${g.harness}|${g.frameworkVersion ?? ''}`} group={g} />
            ))}
          </SpaceBetween>
        )}
      </div>
    </Container>
  );
}
