// The document screen ('/documents', menu "사내 문서"; W29, BR50.3, AC4.3.1, AC4.3.3): the
// documents of every space's document catalog with title, kind, the space (and its project),
// the linked intents as links to their detail ('스페이스 전체' when none, '찾지 못한 연결 n건'
// for links not found) and the last sync in this computer's time zone. The space filter stays
// in the address (?spaceKey=). Document contents are never read or shown (C14).
// U38 (BR381.2, BR384.1): the shared PageHeader, then the list as the full-page table with an h2
// header (its space filter unchanged).
import Box from '@cloudscape-design/components/box';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Select from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback, useEffect, useState } from 'react';
import type { ReferenceDocument } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { followHandler, navigate, useLocationState } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { useRequest } from '../u3-hierarchy-people/use-request.ts';
import { fetchDocuments, fetchFacets } from './api.ts';
import { localTime } from './format.ts';
import { documentsHref, DOCUMENTS_PATH, intentHref } from './paths.ts';

interface SpaceOption {
  readonly value: string;
  readonly label: string;
}

function useSpaceOptions(): SpaceOption[] {
  const t = useT();
  const { reportError } = useShell();
  const [spaces, setSpaces] = useState<SpaceOption[]>([]);
  useEffect(() => {
    let active = true;
    fetchFacets().then(
      (res) => {
        if (!active) return;
        setSpaces(
          res.data.spaces.map((s) => ({
            value: s.value,
            label: s.context
              ? t('u6.documents.spaceOf', { space: s.label, project: s.context })
              : s.label,
          })),
        );
      },
      (err: unknown) => {
        if (active) reportError(err);
      },
    );
    return () => {
      active = false;
    };
  }, [reportError, t]);
  return spaces;
}

/** The linked-intents cell (BR50.3). */
export function LinkedIntents({ doc }: { doc: ReferenceDocument }) {
  const t = useT();
  return (
    <SpaceBetween size="xxxs">
      {doc.scope === 'space' && <span>{t('u6.documents.wholeSpace')}</span>}
      {doc.linkedIntents.map((i) => (
        <Link
          key={i.intentKey}
          href={intentHref(i.intentKey)}
          onFollow={followHandler(intentHref(i.intentKey))}
          data-testid="u6-doc-intent"
        >
          {i.label}
        </Link>
      ))}
      {doc.unresolvedLinks > 0 && (
        <Box variant="small" data-testid="u6-doc-unresolved">
          {t('u6.documents.unresolved', { count: doc.unresolvedLinks })}
        </Box>
      )}
    </SpaceBetween>
  );
}

export function DocumentsPage() {
  const t = useT();
  const { lang } = useShell();
  const { params } = useLocationState();
  const spaceKey = params.get('spaceKey') || undefined;
  const load = useCallback(() => fetchDocuments(spaceKey ? { spaceKey } : {}), [spaceKey]);
  const docs = useRequest(`u6:documents:${spaceKey ?? ''}`, load);
  const spaces = useSpaceOptions();
  const answer = docs.value ?? docs.stale;
  const all: SpaceOption = { value: '', label: t('u6.documents.allSpaces') };
  const selected =
    spaces.find((s) => s.value === spaceKey) ??
    (spaceKey ? { value: spaceKey, label: spaceKey } : all);
  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u6.crumb.dashboard'), href: '/' },
        { text: t('u6.documents.title'), href: DOCUMENTS_PATH },
      ]}
    >
      <div data-testid="u6-documents-page">
        <SpaceBetween size="l">
          <PageHeader title={t('u6.documents.title')} description={t('u6.documents.description')} />
          <Table
            data-testid="u6-documents-table"
            variant="full-page"
            header={<Header variant="h2">{t('u6.documents.listHeader')}</Header>}
            wrapLines
            loading={!answer}
            loadingText={t('u6.loading')}
            items={[...(answer?.data ?? [])]}
            trackBy="documentId"
            filter={
              <div data-testid="u6-documents-space">
                <Select
                  selectedOption={selected}
                  onChange={({ detail }) =>
                    navigate(documentsHref(detail.selectedOption.value || undefined))
                  }
                  options={[all, ...spaces]}
                  ariaLabel={t('u6.documents.space')}
                />
              </div>
            }
            // U46 (BR461.1, BR462.1): the empty-state kit; the screen still picks the sentence.
            empty={
              <LazyEmptyState
                place="governance.documents"
                fallback={spaceKey ? t('u6.documents.empty') : t('u6.documents.emptyAll')}
                testId="u6-documents-empty"
              />
            }
            columnDefinitions={[
              {
                id: 'title',
                header: t('u6.documents.col.title'),
                isRowHeader: true,
                cell: (d) => <span data-testid="u6-doc-title">{d.title}</span>,
              },
              { id: 'kind', header: t('u6.documents.col.kind'), cell: (d) => d.kind },
              {
                id: 'space',
                header: t('u6.documents.col.space'),
                cell: (d) =>
                  t('u6.documents.spaceOf', { space: d.spaceName, project: d.projectName }),
              },
              {
                id: 'intents',
                header: t('u6.documents.col.intents'),
                cell: (d) => <LinkedIntents doc={d} />,
              },
              {
                id: 'synced',
                header: t('u6.documents.col.synced'),
                cell: (d) => localTime(d.lastSyncedAt, lang) ?? t('u6.documents.never'),
              },
            ]}
          />
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
