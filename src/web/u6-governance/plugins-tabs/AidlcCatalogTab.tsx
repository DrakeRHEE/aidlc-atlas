// AI-DLC plugin tab (mockups 4.1; BR125.1, BR125.2, AC4.2.1-AC4.2.3, AC4.1.4-AC4.1.6): the
// manifests of every active plugin folder as Cloudscape cards, two or three a row - name,
// version, description, author, dependencies, contribution badges, added or overlaid stages and
// the folder path. A name that two folders offer gets one card each, told apart by its folder.
// Read issues ride in one box (50 at most). Every text is a React text child (NFR2.162); there
// is no install, compose or enable control anywhere (FR5.6).
// U42 (BR422.1, BR422.2; SG-10, SG-22): the cards are the full-page variant - the title
// 'AI-DLC 플러그인 (n)' is the head of the cards with no container of its own (no sticky head
// inside a tab) - and each contribution is the tinted neutral name-tag badge, same words.
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Cards from '@cloudscape-design/components/cards';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback } from 'react';
import type { AidlcPluginView } from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../../app-shell/messages.ts';
import { followHandler } from '../../app-shell/router.ts';
import { TintedBadge } from '../../app-shell/visual/index.ts';
import { useRequest } from '../../u3-hierarchy-people/use-request.ts';
import { fetchAidlcPlugins } from '../api.ts';

const SETTINGS_PATH = '/settings';

const stageList = (t: Translate, plugin: AidlcPluginView): string =>
  plugin.addedStages
    .map((s) => (s.phase ? t('u6.adoption.stage', { slug: s.slug, phase: s.phase }) : s.slug))
    .join(', ');

const overlayList = (plugin: AidlcPluginView): string =>
  plugin.overlayTargets.map((o) => `${o.target} (${o.phase})`).join(', ');

export function AidlcCatalogTab() {
  const t = useT();
  const load = useCallback(() => fetchAidlcPlugins(), []);
  const catalog = useRequest('u6:aidlc-plugins', load);
  const answer = catalog.value ?? catalog.stale;
  if (!answer) return <Box data-testid="u6-aidlc-loading">{t('u6.loading')}</Box>;
  const { data, meta } = answer;

  const settingsLink = (
    <Link
      href={SETTINGS_PATH}
      onFollow={followHandler(SETTINGS_PATH)}
      data-testid="u6-aidlc-to-settings"
    >
      {t('u6.aidlc.toSettings')}
    </Link>
  );

  if (data.folders.length === 0) {
    return (
      // U46 (BR461.1, BR463.2, NFR3.464): the empty-state kit, and the settings link right
      // under it as the link it was (an action would be a button without its href).
      <SpaceBetween size="s" data-testid="u6-aidlc-no-folders">
        <LazyEmptyState place="governance.aidlcFolders" fallback={t('u6.aidlc.noFolders')} />
        {settingsLink}
      </SpaceBetween>
    );
  }

  const emptyFolders = data.folders.filter((f) => f.pluginCount === 0);
  return (
    <SpaceBetween size="m">
      <SpaceBetween direction="horizontal" size="xs" alignItems="center">
        <Box data-testid="u6-aidlc-folders">
          {t('u6.aidlc.folders', {
            count: data.folders.length,
            list: data.folders.map((f) => f.label).join(', '),
          })}
        </Box>
        {settingsLink}
      </SpaceBetween>
      {emptyFolders.map((folder) => (
        <Box key={folder.sourceId} data-testid="u6-aidlc-empty-folder">
          {t('u6.aidlc.emptyFolder', { label: folder.label })}
        </Box>
      ))}
      {meta.readIssues.length > 0 && (
        <Alert type="warning" data-testid="u6-aidlc-read-issues">
          <SpaceBetween size="xxs">
            <Box variant="strong">
              {t('u6.aidlc.readIssues', { count: meta.readIssues.length })}
            </Box>
            {meta.readIssues.map((issue) => (
              <Box key={`${issue.sourceLabel}/${issue.file}/${issue.reason}`} variant="small">
                {t('u6.aidlc.readIssue', {
                  label: issue.sourceLabel,
                  file: issue.file,
                  reason: issue.reason,
                })}
              </Box>
            ))}
            {meta.readIssuesTruncated && (
              <Box variant="small" data-testid="u6-aidlc-read-issues-more">
                {t('u6.aidlc.readIssuesTruncated')}
              </Box>
            )}
          </SpaceBetween>
        </Alert>
      )}
      <Cards<AidlcPluginView>
        // U42 (BR422.1): full-page, so the h2 head is the cards' own title, not a box of its own.
        variant="full-page"
        data-testid="u6-aidlc-cards"
        items={[...data.plugins]}
        trackBy={(plugin) => `${plugin.sourceLabel}/${plugin.pluginDir}`}
        cardsPerRow={[{ cards: 1 }, { minWidth: 600, cards: 2 }, { minWidth: 1000, cards: 3 }]}
        header={
          <Header variant="h2" counter={`(${data.plugins.length})`}>
            {t('u6.aidlc.title')}
          </Header>
        }
        // U46 (BR461.1): the same place as no folder (the same sentence).
        empty={
          <LazyEmptyState
            place="governance.aidlcFolders"
            fallback={t('u6.aidlc.noFolders')}
            testId="u6-aidlc-no-plugins"
          />
        }
        cardDefinition={{
          header: (plugin) => (
            <span data-testid="u6-aidlc-card-name">
              {plugin.name} {plugin.version}
              {plugin.folderName !== plugin.name
                ? ` ${t('u6.aidlc.folderName', { name: plugin.folderName })}`
                : ''}
            </span>
          ),
          sections: [
            {
              id: 'description',
              content: (plugin) => (
                <Box data-testid="u6-aidlc-card-description">{plugin.description ?? ''}</Box>
              ),
            },
            {
              id: 'author',
              content: (plugin) => (
                <Box variant="small" data-testid="u6-aidlc-card-author">
                  {[
                    plugin.authorName ? t('u6.aidlc.author', { name: plugin.authorName }) : '',
                    plugin.dependencies.length > 0
                      ? t('u6.aidlc.dependencies', { list: plugin.dependencies.join(', ') })
                      : '',
                  ]
                    .filter((part) => part !== '')
                    .join(' · ')}
                </Box>
              ),
            },
            {
              id: 'contributes',
              header: t('u6.aidlc.contributes'),
              content: (plugin) => (
                <SpaceBetween direction="horizontal" size="xxs">
                  {plugin.contributionKeys.map((key) => (
                    <TintedBadge
                      key={key}
                      text={t(`u6.aidlc.contribution.${key}`)}
                      testId="u6-aidlc-card-contribution"
                    />
                  ))}
                </SpaceBetween>
              ),
            },
            {
              id: 'stages',
              content: (plugin) => (
                <SpaceBetween size="xxs">
                  {plugin.addedStages.length > 0 && (
                    <Box variant="small" data-testid="u6-aidlc-card-stages">
                      {t('u6.aidlc.addedStages', { list: stageList(t, plugin) })}
                    </Box>
                  )}
                  {plugin.overlayTargets.length > 0 && (
                    <Box variant="small" data-testid="u6-aidlc-card-overlays">
                      {t('u6.aidlc.overlayTargets', { list: overlayList(plugin) })}
                    </Box>
                  )}
                  <Box variant="small" data-testid="u6-aidlc-card-folder">
                    {t('u6.aidlc.folderOf', {
                      dir: `${plugin.sourceLabel}/${plugin.pluginDir}`,
                    })}
                  </Box>
                </SpaceBetween>
              ),
            },
          ],
        }}
      />
    </SpaceBetween>
  );
}
