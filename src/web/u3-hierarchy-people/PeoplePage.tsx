// People S10-p (W14; BR18.1-BR18.9, US2.8, US2.9, NFR6.31, NFR7.7): the people list (50 per
// page) with its basis as text, unresolved clones (bots marked) with [Link a person] and
// [Not a bot], [Mark as bot] for people made from Git, "may be the same person" suggestions
// with [Merge], and [Reset the demo mapping table] in demo mode. Every change sends the
// whole table; 409 and 400 answers keep the previous table and say what happened.
// U38 (BR381.2, BR384.2, BR385.2; AC6.3.3): the title is the shared PageHeader (its count line
// and demo action unchanged); the two source badges ("매핑표", "git" - no parentheses) and "봇"
// are the same tinted neutral badge, so the same kind always looks the same; the clone count is
// a number cell.
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import Modal from '@cloudscape-design/components/modal';
import Pagination from '@cloudscape-design/components/pagination';
import RadioGroup from '@cloudscape-design/components/radio-group';
import Select from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback, useState } from 'react';
import {
  MAX_DISPLAY_NAME_LENGTH,
  PEOPLE_PAGE_SIZE,
  type CloneAttribution,
  type PeopleMapping,
  type PersonSummary,
} from '../../shared/contracts/index.ts';
import { ApiClientError } from '../api/client.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { navigate, useLocationState } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { Avatar, NumberCell, NumberHeader, TintedBadge } from '../app-shell/visual/index.ts';
import { fetchMapping, fetchPeople, resetDemoMapping, saveMapping } from './api.ts';
import { AttributionText } from './Evidence.tsx';
import {
  linkClone,
  mergePeople,
  setBot,
  tableOf,
  type LinkTarget,
  type Table as MappingTable,
} from './mapping-edit.ts';
import { PEOPLE_PATH } from './paths.ts';
import { useRequest } from './use-request.ts';

type Problem =
  | { readonly kind: 'conflict' }
  | { readonly kind: 'switching' }
  | { readonly kind: 'invalid'; readonly field: string }
  | { readonly kind: 'failed' };

const EMAIL_FORM = /^[^@\s]+@[^@\s]+$/;

function problemOf(err: unknown): Problem {
  if (err instanceof ApiClientError && err.code === 'CONFLICT') {
    return err.details.reason === 'mode-switching' ? { kind: 'switching' } : { kind: 'conflict' };
  }
  if (err instanceof ApiClientError && err.code === 'INVALID_INPUT') {
    const fields = err.details.fields as Array<{ field?: string }> | undefined;
    return { kind: 'invalid', field: fields?.[0]?.field ?? '' };
  }
  return { kind: 'failed' };
}

function ProblemAlert(props: { problem: Problem | null; onRefresh: () => void }) {
  const t = useT();
  const { problem } = props;
  if (problem === null) return null;
  if (problem.kind === 'conflict') {
    return (
      <Alert
        type="error"
        data-testid="people-conflict"
        action={
          <Button onClick={props.onRefresh} data-testid="people-refresh">
            {t('u3.people.refresh')}
          </Button>
        }
      >
        {t('u3.people.conflict')}
      </Alert>
    );
  }
  const text =
    problem.kind === 'switching'
      ? t('u3.people.switching')
      : problem.kind === 'invalid'
        ? t('u3.people.invalid', { field: problem.field })
        : t('u3.people.failed');
  return (
    <Alert type="error" data-testid={`people-${problem.kind}`}>
      {text}
    </Alert>
  );
}

/** [Link a person]: an existing mapping-table person or a new one (name, e-mail). */
function LinkModal(props: {
  clone: CloneAttribution | null;
  people: PeopleMapping['people'];
  onDismiss: () => void;
  onSave: (target: LinkTarget) => void;
}) {
  const t = useT();
  // The parent keys this dialog by clone, so every opening starts from these values.
  const [mode, setMode] = useState<'existing' | 'new'>(
    props.people.length > 0 ? 'existing' : 'new',
  );
  const [personId, setPersonId] = useState<string | null>(null);
  const [name, setName] = useState(props.clone?.gitAuthors[0]?.name ?? '');
  const [email, setEmail] = useState(props.clone?.gitAuthors[0]?.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = (): void => {
    if (mode === 'existing') {
      if (personId === null) return setError(t('u3.link.choose'));
      return props.onSave({ personId });
    }
    const trimmed = name.trim();
    if (trimmed === '' || trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
      return setError(t('u3.link.nameRequired'));
    }
    if (email.trim() !== '' && !EMAIL_FORM.test(email.trim()))
      return setError(t('u3.link.emailInvalid'));
    props.onSave({ displayName: trimmed, email: email.trim() === '' ? null : email.trim() });
  };
  const chosen = props.people.find((p) => p.personId === personId);
  return (
    <Modal
      visible={props.clone !== null}
      onDismiss={props.onDismiss}
      header={t('u3.link.title')}
      footer={
        <Box float="right">
          <SpaceBetween direction="horizontal" size="xs">
            <Button variant="link" onClick={props.onDismiss} data-testid="people-link-cancel">
              {t('u3.link.cancel')}
            </Button>
            <Button variant="primary" onClick={save} data-testid="people-link-save">
              {t('u3.link.save')}
            </Button>
          </SpaceBetween>
        </Box>
      }
    >
      <div data-testid="people-link-modal">
        <SpaceBetween size="m">
          <Box variant="code">{props.clone?.cloneId}</Box>
          <FormField label={t('u3.link.mode')}>
            <RadioGroup
              value={mode}
              onChange={({ detail }) => {
                setMode(detail.value as 'existing' | 'new');
                setError(null);
              }}
              items={[
                {
                  value: 'existing',
                  label: t('u3.link.existing'),
                  disabled: props.people.length === 0,
                },
                { value: 'new', label: t('u3.link.new') },
              ]}
            />
          </FormField>
          {mode === 'existing' ? (
            <FormField label={t('u3.link.person')} errorText={error ?? undefined}>
              <div data-testid="people-link-person">
                <Select
                  selectedOption={
                    chosen ? { value: chosen.personId, label: chosen.displayName } : null
                  }
                  onChange={({ detail }) => {
                    setPersonId(detail.selectedOption.value ?? null);
                    setError(null);
                  }}
                  options={props.people.map((p) => ({
                    value: p.personId,
                    label: p.displayName,
                    description: p.emails.join(', '),
                  }))}
                  placeholder={t('u3.link.choose')}
                />
              </div>
            </FormField>
          ) : (
            <SpaceBetween size="s">
              <FormField label={t('u3.link.name')} errorText={error ?? undefined}>
                <div data-testid="people-link-name">
                  <Input
                    value={name}
                    onChange={({ detail }) => setName(detail.value)}
                    ariaLabel={t('u3.link.name')}
                  />
                </div>
              </FormField>
              <FormField label={t('u3.link.email')}>
                <div data-testid="people-link-email">
                  <Input
                    value={email}
                    onChange={({ detail }) => setEmail(detail.value)}
                    ariaLabel={t('u3.link.email')}
                  />
                </div>
              </FormField>
            </SpaceBetween>
          )}
        </SpaceBetween>
      </div>
    </Modal>
  );
}

function PeopleTable(props: {
  people: readonly PersonSummary[];
  page: { page: number; total: number };
  selectedId: string | null;
  onPage: (page: number) => void;
  onMarkBot: (email: string) => void;
}) {
  const t = useT();
  const pages = Math.max(1, Math.ceil(props.page.total / PEOPLE_PAGE_SIZE));
  return (
    <div data-testid="people-table">
      <Table
        variant="container"
        trackBy="personId"
        items={[...props.people]}
        header={<Header counter={`(${props.page.total})`}>{t('u3.people.list')}</Header>}
        // U28 (BR263.2): the people list's "-" becomes the empty-state kit (title of its own).
        empty={<LazyEmptyState place="people.list" fallback="—" testId="people-list-empty" />}
        columnDefinitions={[
          {
            id: 'name',
            header: t('u3.people.column.name'),
            isRowHeader: true,
            cell: (p) => (
              // U14 (BR104.1): the initial avatar with the name (its circle adds no text).
              <span data-testid="people-name">
                {p.personId === props.selectedId ? (
                  <strong>
                    <Avatar name={p.displayName} unresolved={false} />
                  </strong>
                ) : (
                  <Avatar name={p.displayName} unresolved={false} />
                )}
              </span>
            ),
          },
          {
            id: 'origin',
            header: t('u3.people.column.origin'),
            cell: (p) => (
              <TintedBadge text={t(`u3.people.origin.${p.origin}`)} testId="people-origin-badge" />
            ),
          },
          { id: 'emails', header: t('u3.people.column.emails'), cell: (p) => p.emails.join(', ') },
          {
            id: 'clones',
            header: <NumberHeader>{t('u3.people.column.clones')}</NumberHeader>,
            cell: (p) => <NumberCell>{p.cloneCount}</NumberCell>,
          },
          {
            id: 'actions',
            header: t('u3.people.column.actions'),
            cell: (p) =>
              p.origin === 'git' && p.emails[0] ? (
                <Button
                  variant="inline-link"
                  onClick={() => props.onMarkBot(p.emails[0]!)}
                  data-testid="people-mark-bot"
                >
                  {t('u3.people.markBot')}
                </Button>
              ) : null,
          },
        ]}
        pagination={
          pages > 1 ? (
            <Pagination
              currentPageIndex={props.page.page}
              pagesCount={pages}
              onChange={({ detail }) => props.onPage(detail.currentPageIndex)}
            />
          ) : undefined
        }
      />
    </div>
  );
}

function UnresolvedTable(props: {
  clones: readonly CloneAttribution[];
  page: { page: number; total: number };
  onPage: (page: number) => void;
  onLink: (clone: CloneAttribution) => void;
  onNotBot: (email: string) => void;
}) {
  const t = useT();
  const pages = Math.max(1, Math.ceil(props.page.total / PEOPLE_PAGE_SIZE));
  return (
    <div data-testid="people-unresolved">
      <Table
        variant="container"
        trackBy="cloneId"
        items={[...props.clones]}
        header={<Header counter={`(${props.page.total})`}>{t('u3.people.unresolved')}</Header>}
        // U28 (BR263.1): no clone left to link is good news - the kit's ✓ tone.
        empty={
          <LazyEmptyState
            place="people.unresolved"
            fallback={t('u3.people.unresolvedEmpty')}
            testId="people-unresolved-empty"
          />
        }
        columnDefinitions={[
          { id: 'project', header: t('u3.people.column.project'), cell: (c) => c.projectName },
          {
            id: 'clone',
            header: t('u3.people.column.clone'),
            isRowHeader: true,
            // U14 (BR104.1): an unresolved person - the dashed "?" avatar and "미확인 <clone>".
            cell: (c) => <Avatar name={c.cloneId} unresolved />,
          },
          {
            id: 'evidence',
            header: t('u3.people.column.evidence'),
            cell: (c) => (
              <SpaceBetween direction="horizontal" size="xxs">
                <AttributionText attribution={c} />
                {c.isBot && (
                  <TintedBadge text={t('u3.people.botBadge')} testId="people-bot-badge" />
                )}
              </SpaceBetween>
            ),
          },
          {
            id: 'actions',
            header: t('u3.people.column.actions'),
            cell: (c) => (
              <SpaceBetween direction="horizontal" size="xs">
                <Button
                  variant="inline-link"
                  onClick={() => props.onLink(c)}
                  data-testid="people-link"
                >
                  {t('u3.people.link')}
                </Button>
                {c.isBot && c.gitAuthors[0] && (
                  <Button
                    variant="inline-link"
                    onClick={() => props.onNotBot(c.gitAuthors[0]!.email)}
                    data-testid="people-not-bot"
                  >
                    {t('u3.people.notBot')}
                  </Button>
                )}
              </SpaceBetween>
            ),
          },
        ]}
        pagination={
          pages > 1 ? (
            <Pagination
              currentPageIndex={props.page.page}
              pagesCount={pages}
              onChange={({ detail }) => props.onPage(detail.currentPageIndex)}
            />
          ) : undefined
        }
      />
    </div>
  );
}

export function PeoplePage() {
  const t = useT();
  const { reportError } = useShell();
  const { params } = useLocationState();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const unresolvedPage = Math.max(1, Number(params.get('unresolvedPage')) || 1);
  const selectedId = params.get('personId');
  const cloneParam = params.get('cloneId');
  const loadPeople = useCallback(() => fetchPeople(page, unresolvedPage), [page, unresolvedPage]);
  const people = useRequest(`people:${page}:${unresolvedPage}`, loadPeople);
  const loadMapping = useCallback(() => fetchMapping(), []);
  const mapping = useRequest('mapping', loadMapping);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [chosen, setChosen] = useState<CloneAttribution | null>(null);
  // ?cloneId= (from an "Unresolved" link) opens that clone's dialog until it is closed once.
  const [closedParam, setClosedParam] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const view = people.stale;
  const table = mapping.stale?.data ?? null;
  const fromParam =
    cloneParam !== null && cloneParam !== closedParam
      ? (view?.data.unresolvedClones.find((c) => c.cloneId === cloneParam) ?? null)
      : null;
  const linking = chosen ?? fromParam;
  const setLinking = (clone: CloneAttribution | null): void => {
    setChosen(clone);
    if (clone === null) setClosedParam(cloneParam);
  };
  const refresh = (): void => {
    setProblem(null);
    people.reload();
    mapping.reload();
  };

  const save = async (edit: (current: MappingTable) => MappingTable): Promise<void> => {
    // One save at a time: a second click would reuse the same baseUpdatedAt and get a false 409.
    if (table === null || saving) return;
    setSaving(true);
    try {
      await saveMapping({ mapping: edit(tableOf(table)), baseUpdatedAt: table.updatedAt });
      setProblem(null);
      setLinking(null);
      people.reload();
      mapping.reload();
    } catch (err) {
      const found = problemOf(err);
      setProblem(found);
      if (found.kind === 'failed') reportError(err);
    } finally {
      setSaving(false);
    }
  };

  const go = (change: Record<string, number>): void => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(change)) next.set(key, String(value));
    navigate(`${PEOPLE_PATH}?${next.toString()}`);
  };

  const meta = view?.meta;
  const names = new Map<string, string>();
  for (const p of view?.data.people ?? []) names.set(p.personId, p.displayName);
  for (const a of view?.data.attributions ?? []) {
    if (a.personId !== null && a.displayName !== null) names.set(a.personId, a.displayName);
  }
  const selected = selectedId
    ? (view?.data.people.find((p) => p.personId === selectedId) ?? null)
    : null;
  const groupOf = (ids: readonly string[]): PersonSummary[] =>
    ids.map(
      (id) =>
        view?.data.people.find((p) => p.personId === id) ?? {
          personId: id,
          displayName: names.get(id) ?? id,
          emails: id.startsWith('git:')
            ? [id.slice(4)]
            : (table?.people.find((p) => p.personId === id)?.emails ?? []),
          origin: id.startsWith('git:') ? 'git' : 'mapping',
          cloneCount: 0,
        },
    );

  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u3.crumb.dashboard'), href: '/' },
        { text: t('u3.crumb.people'), href: PEOPLE_PATH },
      ]}
    >
      <div data-testid="people-page" aria-busy={saving}>
        <SpaceBetween size="l">
          <PageHeader
            title={t('u3.people.title')}
            description={
              meta ? (
                <span data-testid="people-counts">
                  {t('u3.people.counts', {
                    count: meta.unresolvedClones,
                    bots: meta.unresolvedBots,
                  })}
                </span>
              ) : undefined
            }
            actions={
              meta?.dataMode === 'demo' ? (
                <Button
                  onClick={() => {
                    resetDemoMapping().then(refresh, (err: unknown) => setProblem(problemOf(err)));
                  }}
                  data-testid="people-reset-demo"
                >
                  {t('u3.people.resetDemo')}
                </Button>
              ) : undefined
            }
          />
          {meta?.demoMappingBroken && (
            <Alert type="warning" data-testid="people-demo-broken">
              {t('u3.people.demoBroken')}
            </Alert>
          )}
          <ProblemAlert problem={problem} onRefresh={refresh} />
          {selected && (
            <Container header={<Header variant="h2">{t('u3.people.selected')}</Header>}>
              <div data-testid="people-selected">
                {selected.displayName} — {selected.emails.join(', ')}
              </div>
            </Container>
          )}
          {/* U37 (BR372.4): a nested page-level l stack, not a fragment - under React 19
              SpaceBetween keeps a fragment as one child, so its containers touched. */}
          {view === null ? (
            <Box>{t('u3.loading')}</Box>
          ) : (
            <SpaceBetween size="l">
              <UnresolvedTable
                clones={view.data.unresolvedClones}
                page={{
                  page: view.meta.unresolvedPage.page,
                  total: view.meta.unresolvedPage.total,
                }}
                onPage={(n) => go({ unresolvedPage: n })}
                onLink={setLinking}
                onNotBot={(email) => void save((m) => setBot(m, email, false))}
              />
              <Container header={<Header variant="h2">{t('u3.people.suggestions')}</Header>}>
                <div data-testid="people-suggestions">
                  {view.data.mergeSuggestions.length === 0 ? (
                    // U28 (BR263.1): the merge suggestions' empty state.
                    <LazyEmptyState
                      place="people.suggestions"
                      fallback={t('u3.people.suggestionsEmpty')}
                      testId="people-suggestions-empty"
                    />
                  ) : (
                    <SpaceBetween size="s">
                      {view.data.mergeSuggestions.map((s) => (
                        <SpaceBetween key={s.normalizedName} direction="horizontal" size="s">
                          <span data-testid="people-suggestion">
                            {s.personIds.map((id) => names.get(id) ?? id).join(' · ')}
                          </span>
                          <Button
                            onClick={() => void save((m) => mergePeople(m, groupOf(s.personIds)))}
                            data-testid="people-merge"
                          >
                            {t('u3.people.merge')}
                          </Button>
                        </SpaceBetween>
                      ))}
                    </SpaceBetween>
                  )}
                </div>
              </Container>
              <PeopleTable
                people={view.data.people}
                page={{ page: view.meta.peoplePage.page, total: view.meta.peoplePage.total }}
                selectedId={selectedId}
                onPage={(n) => go({ page: n })}
                onMarkBot={(email) => void save((m) => setBot(m, email, true))}
              />
            </SpaceBetween>
          )}
        </SpaceBetween>
      </div>
      <LinkModal
        key={linking?.cloneId ?? 'closed'}
        clone={linking}
        people={table?.people ?? []}
        onDismiss={() => setLinking(null)}
        onSave={(target) => {
          if (linking) void save((m) => linkClone(m, linking.cloneId, target));
        }}
      />
    </ShellLayout>
  );
}
