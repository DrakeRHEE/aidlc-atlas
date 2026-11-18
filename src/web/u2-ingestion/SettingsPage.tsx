// Settings screen S8 (BR13.3, BR8.1-BR8.4, BR7.1, NFR1.17, NFR7.3): the source table (kind,
// location, role, status, failure reason, last read, remove with confirmation), the add form
// (field-level errors; values stay on failure, AC1.1.5) and the automatic read interval.
// U15 (NFR3.151): the plugin-folder kind text, and the read-only sample plugin folder row of
// demo mode (a "sample" badge, no remove button).
// U16 (BR128.2, FR4.1): the add form's kind menu carries the plugin folder, with the
// interaction-spec error wordings (empty path / outside the source root / no such folder), a
// loading [추가] button and [취소]/Esc giving the focus back to it.
// U24 (BR224, ADR-002): the "조직 기준선" section of the value screens, placed directly after
// the existing sections (the screen-to-screen direction web-u2 is allowed). Its code loads
// lazily through the U10 place; the existing sections are unchanged.
// U38 (BR381.2, BR381.3, BR385.2): the breadcrumbs start at the dashboard ("대시보드 › 설정"),
// the title is the shared PageHeader with a one-line description, and the sample badge is the
// tinted name-tag badge.
// U42 (BR425.1, BR425.2; requester FD Q1 A): every input of the add form and the read interval
// sits in the visual-kit FieldWidth (480 px), and the read interval's [저장] moves into its
// Form actions (one save button per container, lower right); saving, checks and wordings stay.
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Form from '@cloudscape-design/components/form';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import Modal from '@cloudscape-design/components/modal';
import Select from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Table from '@cloudscape-design/components/table';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_AUTO_INTERVAL_MINUTES,
  MIN_AUTO_INTERVAL_MINUTES,
  SOURCE_WARNING_THRESHOLD,
  type RegisteredSourceKind,
  type Source,
} from '../../shared/contracts/index.ts';
import { ApiClientError } from '../api/client.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { FieldWidth, TintedBadge } from '../app-shell/visual/index.ts';
import { BaselineSettingsPlace } from '../u10-value-insights/boundary.tsx';
import { BriefingSettingsPlace } from '../u11-briefing/settings/boundary.tsx';
import { addSource, fetchSources, removeSource, saveSettings } from './api.ts';
import { ReadSettingsPlace } from './read-settings/load.ts';
import { formatTime, setU2State, useU2State } from './store.ts';

type FieldErrors = Partial<Record<'location' | 'tokenEnvVar', string>>;

function statusCell(t: Translate, s: Source) {
  if (s.status === 'ok' && s.failureReason) {
    return (
      <StatusIndicator type="warning">
        {t('u2.settings.status.stale', {
          reason: s.failureMessage ?? t(`u1.shell.partial.reason.${s.failureReason}`),
        })}
      </StatusIndicator>
    );
  }
  // U31 (C57): reading = still being read, or shown from the read cache before the first read.
  const type =
    s.status === 'ok'
      ? 'success'
      : s.status === 'failed'
        ? 'error'
        : s.status === 'reading'
          ? 'in-progress'
          : 'pending';
  return <StatusIndicator type={type}>{t(`u2.settings.status.${s.status}`)}</StatusIndicator>;
}

function SourceTable(props: { sources: readonly Source[]; onRemove: (s: Source) => void }) {
  const t = useT();
  const { lang } = useShell();
  const dash = t('u1.dash');
  return (
    <div data-testid="settings-source-table">
      <Table
        variant="embedded"
        items={[...props.sources]}
        trackBy="sourceId"
        // U28 (BR263.2): today's wording is the kit's title, plus one line of description.
        empty={
          <LazyEmptyState
            place="settings.sources"
            fallback={t('u2.settings.sources.empty')}
            testId="settings-sources-empty"
          />
        }
        columnDefinitions={[
          {
            id: 'kind',
            header: t('u2.settings.col.kind'),
            // U15 (NFR3.151, NFR8.151): the sample plugin folder row carries a "sample" badge.
            cell: (s) =>
              s.sample ? (
                <SpaceBetween size="xs" direction="horizontal">
                  <span>{t(`u2.settings.kind.${s.kind}`)}</span>
                  <span data-testid="settings-source-sample">
                    <TintedBadge text={t('u2.settings.sample')} />
                  </span>
                </SpaceBetween>
              ) : (
                t(`u2.settings.kind.${s.kind}`)
              ),
          },
          { id: 'location', header: t('u2.settings.col.location'), cell: (s) => s.location },
          {
            id: 'role',
            header: t('u2.settings.col.role'),
            cell: (s) => (s.role ? t(`u2.settings.role.${s.role}`) : dash),
          },
          { id: 'status', header: t('u2.settings.col.status'), cell: (s) => statusCell(t, s) },
          {
            id: 'reason',
            header: t('u2.settings.col.reason'),
            cell: (s) =>
              s.status === 'failed' && s.failureReason
                ? `${t(`u1.shell.partial.reason.${s.failureReason}`)}${s.failureMessage ? ` — ${s.failureMessage}` : ''}`
                : dash,
          },
          {
            id: 'lastRead',
            header: t('u2.settings.col.lastRead'),
            cell: (s) => formatTime(s.lastReadAt, lang) ?? dash,
          },
          {
            id: 'actions',
            header: t('u2.settings.col.actions'),
            // U15 (BR113.2): the sample row is never saved, so it has no remove button.
            cell: (s) =>
              s.sample ? (
                <span
                  title={t('u2.settings.sample.readOnly')}
                  data-testid="settings-source-readonly"
                >
                  {dash}
                </span>
              ) : (
                <Button
                  variant="inline-link"
                  ariaLabel={`${t('u2.settings.remove')} ${s.location}`}
                  data-testid="settings-source-remove"
                  onClick={() => props.onRemove(s)}
                >
                  {t('u2.settings.remove')}
                </Button>
              ),
          },
        ]}
      />
    </div>
  );
}

function AddSourceForm(props: { onAdded: () => void }) {
  const t = useT();
  const { reportError } = useShell();
  const [kind, setKind] = useState<RegisteredSourceKind>('local');
  const [location, setLocation] = useState('');
  const [tokenEnvVar, setTokenEnvVar] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitButton = useRef<{ focus(): void } | null>(null);
  // U16 (BR128.2, FR4.1): the kind menu gains the plugin folder.
  const kindOptions = (['local', 'git-hosting', 'plugin-folder'] as const).map((value) => ({
    value,
    label: t(`u2.settings.kind.${value}`),
  }));
  /** U16 (BR128.2): Esc or [취소] clears the draft and gives the focus back to [추가]. */
  const cancel = (): void => {
    setLocation('');
    setTokenEnvVar('');
    setErrors({});
    setDone(null);
    submitButton.current?.focus();
  };

  const submit = (): void => {
    // U16 (interaction-spec SourceAddPluginFolder): an empty path is refused before sending.
    if (location.trim() === '') {
      setErrors({ location: t('u2.settings.reason.empty-path') });
      return;
    }
    setBusy(true);
    setDone(null);
    addSource({
      kind,
      location,
      ...(kind === 'git-hosting' && tokenEnvVar !== '' ? { tokenEnvVar } : {}),
    })
      .then(
        (res) => {
          setErrors({});
          setDone(
            res && res.data.status === 'not-read-yet'
              ? t('u2.settings.add.done')
              : t('u2.settings.add.exists'),
          );
          setLocation('');
          setTokenEnvVar('');
          props.onAdded();
        },
        (err: unknown) => {
          if (err instanceof ApiClientError && err.code === 'INVALID_INPUT') {
            const fields =
              (err.details.fields as Array<{ field: string; reason: string }> | undefined) ?? [];
            const next: FieldErrors = {};
            for (const f of fields) {
              const field =
                f.field.replace(/^\//, '') === 'tokenEnvVar' ? 'tokenEnvVar' : 'location';
              // U16: for a plugin folder an invalid-path is the path-safety refusal
              // ("출처 루트 밖이라 추가할 수 없습니다", interaction-spec).
              const reason =
                kind === 'plugin-folder' && f.reason === 'invalid-path' ? 'outside-root' : f.reason;
              const key = `u2.settings.reason.${reason}`;
              const text = t(key);
              next[field] = text === key ? t('u2.settings.reason.unknown') : text;
            }
            setErrors(
              Object.keys(next).length > 0 ? next : { location: t('u2.settings.reason.unknown') },
            );
          } else reportError(err);
        },
      )
      .finally(() => setBusy(false));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        cancel();
      }}
      data-testid="settings-add-form"
    >
      <Form
        actions={
          <SpaceBetween direction="horizontal" size="xs">
            <Button
              variant="link"
              formAction="none"
              onClick={cancel}
              data-testid="settings-add-cancel"
            >
              {t('u2.settings.add.cancel')}
            </Button>
            <Button
              variant="primary"
              formAction="submit"
              loading={busy}
              ref={(b) => {
                submitButton.current = b;
              }}
              data-testid="settings-add-submit"
            >
              {t('u2.settings.add.submit')}
            </Button>
          </SpaceBetween>
        }
      >
        <SpaceBetween size="m">
          <FormField label={t('u2.settings.add.kind')}>
            <FieldWidth>
              <div data-testid="settings-add-kind">
                <Select
                  selectedOption={kindOptions.find((o) => o.value === kind) ?? null}
                  options={kindOptions}
                  onChange={(e) => setKind(e.detail.selectedOption.value as RegisteredSourceKind)}
                />
              </div>
            </FieldWidth>
          </FormField>
          <FormField
            label={t('u2.settings.add.location')}
            description={t(`u2.settings.add.location.${kind}`)}
            errorText={errors.location}
          >
            <FieldWidth>
              <Input
                value={location}
                onChange={(e) => setLocation(e.detail.value)}
                data-testid="settings-add-location"
              />
            </FieldWidth>
          </FormField>
          {kind === 'git-hosting' && (
            <FormField
              label={t('u2.settings.add.token')}
              description={t('u2.settings.add.token.hint')}
              errorText={errors.tokenEnvVar}
            >
              <FieldWidth>
                <Input
                  value={tokenEnvVar}
                  onChange={(e) => setTokenEnvVar(e.detail.value)}
                  data-testid="settings-add-token"
                />
              </FieldWidth>
            </FormField>
          )}
          {done && (
            <Box data-testid="settings-add-done" color="text-status-success">
              {done}
            </Box>
          )}
        </SpaceBetween>
      </Form>
    </form>
  );
}

function IntervalForm() {
  const t = useT();
  const { reportError, refreshStatus, status } = useShell();
  const u2 = useU2State();
  const saved = u2.settings?.autoIntervalMinutes ?? status?.autoIntervalMinutes ?? 5;
  // The field shows the saved value until the person types (draft).
  const [draft, setValue] = useState<string | null>(null);
  const value = draft ?? String(saved);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = (): void => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < MIN_AUTO_INTERVAL_MINUTES || n > MAX_AUTO_INTERVAL_MINUTES) {
      setMessage({ ok: false, text: t('u2.settings.interval.invalid') });
      return;
    }
    saveSettings({ autoIntervalMinutes: n }).then(
      (res) => {
        if (res) setU2State({ settings: res.data });
        setMessage({ ok: true, text: t('u2.settings.interval.saved') });
        refreshStatus();
      },
      (err: unknown) => {
        if (err instanceof ApiClientError && err.code === 'INVALID_INPUT') {
          setMessage({ ok: false, text: t('u2.settings.interval.invalid') });
        } else reportError(err);
      },
    );
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      data-testid="settings-interval-form"
    >
      {/* U42 (BR425.2): the one [저장] at the container's lower right, as Form actions. */}
      <Form
        actions={
          <Button variant="primary" formAction="submit" data-testid="settings-interval-save">
            {t('u2.settings.interval.save')}
          </Button>
        }
      >
        <SpaceBetween size="s">
          <FormField
            label={t('u2.settings.interval.label')}
            errorText={message && !message.ok ? message.text : undefined}
          >
            <FieldWidth>
              <Input
                type="number"
                inputMode="numeric"
                value={value}
                onChange={(e) => setValue(e.detail.value)}
                data-testid="settings-interval-input"
              />
            </FieldWidth>
          </FormField>
          {message?.ok && (
            <Box color="text-status-success" data-testid="settings-interval-saved">
              {message.text}
            </Box>
          )}
        </SpaceBetween>
      </Form>
    </form>
  );
}

export function SettingsPage() {
  const t = useT();
  const { reportError, dataVersion, statusMeta } = useShell();
  const u2 = useU2State();
  const [pending, setPending] = useState<Source | null>(null);
  const reload = useCallback(() => {
    fetchSources().then(
      (res) => setU2State({ sources: res.data }),
      (err: unknown) => reportError(err),
    );
  }, [reportError]);
  useEffect(reload, [reload, dataVersion]);
  const sources = u2.sources ?? [];

  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u2.crumb.dashboard'), href: '/' },
        { text: t('u2.settings.title'), href: '/settings' },
      ]}
    >
      <SpaceBetween size="l">
        <PageHeader title={t('u2.settings.title')} description={t('u2.settings.description')} />
        <Container header={<Header variant="h2">{t('u2.settings.sources.title')}</Header>}>
          <SpaceBetween size="m">
            {sources.length > SOURCE_WARNING_THRESHOLD && (
              <Alert type="warning" data-testid="settings-too-many">
                {t('u2.settings.sources.tooMany')}
              </Alert>
            )}
            <SourceTable sources={sources} onRemove={setPending} />
            {/* U31 (BR314.3, BR315.5): the large files and the read cache, real mode only. */}
            {statusMeta?.dataMode === 'real' && (
              <ReadSettingsPlace sources={sources} onChanged={reload} />
            )}
          </SpaceBetween>
        </Container>
        <Container header={<Header variant="h2">{t('u2.settings.add.title')}</Header>}>
          <AddSourceForm onAdded={reload} />
        </Container>
        <Container header={<Header variant="h2">{t('u2.settings.interval.title')}</Header>}>
          <IntervalForm />
        </Container>
        <BaselineSettingsPlace />
        {/* U35 (BR357.3): the briefing part, after the organization baseline. */}
        <BriefingSettingsPlace />
      </SpaceBetween>
      <Modal
        visible={pending !== null}
        onDismiss={() => setPending(null)}
        header={t('u2.settings.remove.confirmTitle')}
        footer={
          <Box float="right">
            <SpaceBetween size="xs" direction="horizontal">
              <Button
                variant="link"
                onClick={() => setPending(null)}
                data-testid="settings-remove-cancel"
              >
                {t('u2.settings.remove.cancel')}
              </Button>
              <Button
                variant="primary"
                data-testid="settings-remove-confirm"
                onClick={() => {
                  const target = pending;
                  setPending(null);
                  if (target)
                    removeSource(target.sourceId).then(reload, (err: unknown) => reportError(err));
                }}
              >
                {t('u2.settings.remove')}
              </Button>
            </SpaceBetween>
          </Box>
        }
      >
        <span data-testid="settings-remove-body">
          {pending ? t('u2.settings.remove.confirmBody', { location: pending.location }) : null}
        </span>
      </Modal>
    </ShellLayout>
  );
}
