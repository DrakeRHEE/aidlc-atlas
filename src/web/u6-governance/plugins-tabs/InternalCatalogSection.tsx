// In-house tool catalog section (W26; BR44.2-BR44.4, US4.1). U16 (BR128.1, BR128.4): the old
// "카탈로그" tab moved under the new 사내 도구 tab unchanged - the same form, table, dialogs and
// test ids; only the file name and the tab it sits in changed.
// Catalog tab (W26; BR44.2-BR44.4, US4.1): the current mode's catalog as a table with the form
// beside it, [Delete] behind a confirm dialog that gives the focus back to its own button on
// cancel, the demo-base note and [Reset to the demo catalog] in demo mode, and the count of
// entries left out when read (NFR6.56). Names, tools and descriptions are text only; a
// documentation link is drawn only for http(s) addresses and opens a new window without the
// opener or referrer (NFR2.34).
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Grid from '@cloudscape-design/components/grid';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback, useRef, useState } from 'react';
import { HARNESS_LABELS, HARNESSES, type CatalogEntry } from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../../app-shell/messages.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { useRequest } from '../../u3-hierarchy-people/use-request.ts';
import { deleteEntry, fetchCatalog, resetDemoCatalog } from '../api.ts';
import { CatalogForm } from './CatalogForm.tsx';
import { DeleteConfirm } from './DeleteConfirm.tsx';

type Editing = { readonly entry: CatalogEntry | null; readonly key: number } | null;
type Focusable = { focus(): void };

const isHttp = (link: string): boolean => {
  const lower = link.toLowerCase();
  return lower.startsWith('https://') || lower.startsWith('http://');
};

export function InternalCatalogSection() {
  const t = useT();
  const { reportError } = useShell();
  const load = useCallback(() => fetchCatalog(), []);
  const catalog = useRequest('u6:catalog', load);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<CatalogEntry | null>(null);
  const [resetting, setResetting] = useState(false);
  const deleteButtons = useRef(new Map<string, Focusable | null>());
  const addButton = useRef<Focusable | null>(null);
  const resetButton = useRef<Focusable | null>(null);
  const answer = catalog.value ?? catalog.stale;
  const view = answer?.data;
  const meta = answer?.meta;

  const focusLater = (target: Focusable | null | undefined): void => {
    setTimeout(() => target?.focus(), 0);
  };
  const cancelDelete = (): void => {
    const id = deleting?.catalogId;
    setDeleting(null);
    if (id) focusLater(deleteButtons.current.get(id));
  };
  const confirmDelete = async (): Promise<void> => {
    if (!deleting) return;
    try {
      await deleteEntry(deleting.catalogId, view?.updatedAt ?? null);
    } catch (err) {
      reportError(err);
    }
    setDeleting(null);
    catalog.reload();
    focusLater(addButton.current);
  };
  const confirmReset = async (): Promise<void> => {
    try {
      await resetDemoCatalog();
    } catch (err) {
      reportError(err);
    }
    setResetting(false);
    setEditing(null);
    catalog.reload();
    focusLater(resetButton.current);
  };

  if (!view || !meta) return <Box data-testid="u6-catalog-loading">{t('u6.loading')}</Box>;

  const table = (
    <Table
      data-testid="u6-catalog-table"
      variant="container"
      items={[...view.entries]}
      trackBy="catalogId"
      wrapLines
      header={
        <Header
          variant="h2"
          counter={`(${view.entries.length})`}
          actions={
            <SpaceBetween direction="horizontal" size="xs">
              {meta.dataMode === 'demo' && (
                <Button
                  ref={(b) => {
                    resetButton.current = b;
                  }}
                  disabled={view.isDemoBase}
                  onClick={() => setResetting(true)}
                  data-testid="u6-catalog-reset"
                >
                  {t('u6.catalog.reset')}
                </Button>
              )}
              <Button
                variant="primary"
                ref={(b) => {
                  addButton.current = b;
                }}
                onClick={() => setEditing({ entry: null, key: Date.now() })}
                data-testid="u6-catalog-add"
              >
                {t('u6.catalog.add')}
              </Button>
            </SpaceBetween>
          }
        >
          {t('u6.catalog.title')}
        </Header>
      }
      // U46 (BR461.1): the empty-state kit, today's sentence as its title.
      empty={
        <LazyEmptyState
          place="governance.catalog"
          fallback={t('u6.catalog.empty')}
          testId="u6-catalog-empty"
        />
      }
      columnDefinitions={[
        {
          id: 'name',
          header: t('u6.catalog.col.name'),
          cell: (e) => <span data-testid="u6-catalog-name">{e.name}</span>,
        },
        { id: 'tool', header: t('u6.catalog.col.tool'), cell: (e) => e.tool },
        {
          id: 'harnesses',
          header: t('u6.catalog.col.harnesses'),
          cell: (e) => {
            const on = HARNESSES.filter((h) => e.harnessAvailability[h]);
            return on.length === 0
              ? t('u6.catalog.noHarness')
              : on.map((h) => t('u6.catalog.offered', { harness: HARNESS_LABELS[h] })).join(', ');
          },
        },
        {
          id: 'pluginIds',
          header: t('u6.catalog.col.pluginIds'),
          cell: (e) =>
            HARNESSES.filter((h) => e.pluginIds[h])
              .map((h) => `${HARNESS_LABELS[h]}: ${e.pluginIds[h]}`)
              .join(', '),
        },
        {
          id: 'description',
          header: t('u6.catalog.col.description'),
          cell: (e) => e.description ?? '',
        },
        {
          id: 'docLink',
          header: t('u6.catalog.col.docLink'),
          cell: (e) =>
            e.docLink && isHttp(e.docLink) ? (
              <Link href={e.docLink} external target="_blank" rel="noopener noreferrer">
                {t('u6.catalog.docLinkText')}
              </Link>
            ) : null,
        },
        {
          id: 'actions',
          header: t('u6.catalog.col.actions'),
          cell: (e) => (
            <SpaceBetween direction="horizontal" size="xxs">
              <Button
                variant="inline-link"
                ariaLabel={`${t('u6.catalog.edit')} ${e.name}`}
                onClick={() => setEditing({ entry: e, key: Date.now() })}
                data-testid="u6-catalog-edit"
              >
                {t('u6.catalog.edit')}
              </Button>
              <Button
                variant="inline-link"
                ariaLabel={`${t('u6.catalog.delete')} ${e.name}`}
                ref={(b) => {
                  deleteButtons.current.set(e.catalogId, b);
                }}
                onClick={() => setDeleting(e)}
                data-testid="u6-catalog-delete"
              >
                {t('u6.catalog.delete')}
              </Button>
            </SpaceBetween>
          ),
        },
      ]}
    />
  );

  return (
    <SpaceBetween size="m">
      {view.isDemoBase && (
        <Alert type="info" data-testid="u6-catalog-demo-base">
          {t('u6.catalog.demoBase')}
        </Alert>
      )}
      {meta.droppedEntries > 0 && (
        <Alert type="warning">
          <span data-testid="u6-catalog-dropped">
            {t('u6.catalog.dropped', { count: meta.droppedEntries })}
          </span>
        </Alert>
      )}
      {meta.demoBaseBroken && (
        <Alert type="warning" data-testid="u6-catalog-demo-broken">
          {t('u6.catalog.demoBroken')}
        </Alert>
      )}
      {editing ? (
        <Grid
          gridDefinition={[{ colspan: { default: 12, m: 7 } }, { colspan: { default: 12, m: 5 } }]}
        >
          {table}
          <CatalogForm
            key={editing.key}
            entry={editing.entry}
            baseUpdatedAt={view.updatedAt}
            onSaved={() => {
              setEditing(null);
              catalog.reload();
              focusLater(addButton.current);
            }}
            onCancel={() => setEditing(null)}
            onReload={() => catalog.reload()}
          />
        </Grid>
      ) : (
        table
      )}
      <DeleteConfirm
        visible={deleting !== null}
        title={t('u6.delete.title')}
        body={t('u6.delete.body', { name: deleting?.name ?? '' })}
        confirmLabel={t('u6.delete.confirm')}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
        testId="u6-delete-modal"
      />
      <DeleteConfirm
        visible={resetting}
        title={t('u6.reset.title')}
        body={t('u6.reset.body')}
        confirmLabel={t('u6.reset.confirm')}
        onConfirm={confirmReset}
        onCancel={() => {
          setResetting(false);
          focusLater(resetButton.current);
        }}
        testId="u6-reset-modal"
      />
    </SpaceBetween>
  );
}
