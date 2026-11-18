// U35 settings briefing part (BR357.3, BR355.1-BR355.3, AC4.3.1, AC4.3.2, AC4.3.5; Q3 A; C53), in
// the lazy `briefing-settings` chunk. One container "브리핑" (id `briefing`, the target of the U32
// enable link) with three fields only - the profile name, the Region and the model (an input that
// suggests the known global profiles with their names) - no key or token field. Under them one
// guide line, [저장] (one PUT of the three values), each 400 reason under its own field (the
// default profile with its own wording) and a "saved" line. Sample mode has no settings: one line.
// Every text is a React text child; no new CSS value.
// U36 (rules.md BR361.5, BR362.3, BR362.4, BR363.3, BR366.6; logical-components.md LC-20;
// requester decision 2026-11-17 A): in real mode the part loads the `briefing-controls` module once
// through the door's loader and draws its controls above the form (the switch, the limit, the
// period and the consent line). Switching on without a valid consent, [다시 동의] and saving another
// recipient while on open that module's consent modal first; [동의하고 켜기] sends the one PUT with
// consentAccepted and the recipient the modal showed (consentFor); a 409 consent-stale asks the
// settings again and shows the modal with the new values.
import Autosuggest from '@cloudscape-design/components/autosuggest';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Form from '@cloudscape-design/components/form';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import { useEffect, useState } from 'react';
import {
  BRIEFING_SETTINGS_FIELDS,
  type BriefingSettingsField,
  type BriefingSettingsUpdate,
  type BriefingSettingsView,
} from '../../../shared/contracts/index.ts';
import { MODEL_SUGGESTIONS, modelLabel } from '../../../shared/briefing-models.ts';
import { ApiClientError } from '../../api/client.ts';
import type { Translate } from '../../app-shell/messages.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { fetchBriefingSettings, saveBriefingSettings } from './api.ts';
import type { BriefingSettingsPartProps } from './boundary.tsx';
import type { ControlsReason } from './BriefingControls.tsx';
import { useSettingsT } from './settings-messages.ts';

type ControlsModule = Awaited<ReturnType<BriefingSettingsPartProps['loadControls']>>;

type Draft = Record<BriefingSettingsField, string>;
type FieldErrors = Partial<Record<BriefingSettingsField, string>>;
type RealView = Extract<BriefingSettingsView, { sampleMode: false }>;

const P = 'u11.briefing-settings.';
const REASONS = new Set(['invalid', 'unknown-region', 'invalid-model', 'secret-like']);
const OPTIONS = MODEL_SUGGESTIONS.map((s) => ({ value: s.value, description: s.label }));

const isField = (v: unknown): v is BriefingSettingsField =>
  (BRIEFING_SETTINGS_FIELDS as readonly unknown[]).includes(v);

/** C53 400 details.fields[] as wordings; the default profile has its own (BR357.3). */
export function fieldErrorsOf(err: unknown, draft: Draft, t: Translate): FieldErrors | null {
  if (!(err instanceof ApiClientError) || err.code !== 'INVALID_INPUT') return null;
  const fields = Array.isArray(err.details.fields) ? err.details.fields : [];
  const errors: FieldErrors = {};
  for (const entry of fields as Array<{ field?: unknown; reason?: unknown }>) {
    if (!isField(entry?.field) || typeof entry.reason !== 'string' || !REASONS.has(entry.reason)) {
      continue;
    }
    const isDefault =
      entry.field === 'profileName' &&
      entry.reason === 'invalid' &&
      draft.profileName.trim() === 'default';
    errors[entry.field] = t(`${P}reason.${isDefault ? 'default' : entry.reason}`);
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

type Loaded =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed' }
  | { readonly kind: 'done'; readonly view: BriefingSettingsView };

/** GET the settings again whenever the snapshot (and so the data mode) changes. */
function useSettings(attempt: number) {
  const { dataVersion } = useShell();
  const [loaded, setLoaded] = useState<{ key: string; value: Loaded } | null>(null);
  const key = `${dataVersion}:${attempt}`;
  useEffect(() => {
    let active = true;
    fetchBriefingSettings().then(
      (view) => {
        if (active) setLoaded({ key, value: { kind: 'done', view } });
      },
      () => {
        if (active) setLoaded({ key, value: { kind: 'failed' } });
      },
    );
    return () => {
      active = false;
    };
  }, [key]);
  return loaded !== null && loaded.key === key ? loaded.value : ({ kind: 'loading' } as const);
}

const draftOf = (v: RealView): Draft => ({
  profileName: v.profileName,
  region: v.region,
  modelId: v.modelId,
});
const sameDraft = (a: Draft, b: Draft): boolean =>
  a.profileName === b.profileName && a.region === b.region && a.modelId === b.modelId;

/** U36: the consent the modal asks for - who it shows and what the PUT adds. */
interface Ask {
  readonly recipient: Draft;
  readonly update: BriefingSettingsUpdate;
  /** 'save': the recipient is the form's draft; otherwise the saved one (asked again if stale). */
  readonly saved: boolean;
}

function SettingsForm({
  view,
  onSaved,
  onAsk,
}: {
  view: RealView;
  onSaved(next: BriefingSettingsView): void;
  onAsk(ask: Ask): void;
}) {
  const t = useSettingsT();
  const [draft, setDraft] = useState<Draft>(draftOf(view));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const change = (field: BriefingSettingsField, value: string): void => {
    setDraft((d) => ({ ...d, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setSaved(false);
  };

  const submit = (): void => {
    if (saving) return;
    // BR362.3: another recipient while on is saved only with a consent (the modal first).
    if (view.enabled === true && !sameDraft(draft, draftOf(view))) {
      onAsk({ recipient: draft, update: { ...draft }, saved: false });
      return;
    }
    setSaving(true);
    setSaved(false);
    setSaveError(null);
    setErrors({});
    saveBriefingSettings(draft)
      .then(
        (next) => {
          if (!next.sampleMode) {
            setDraft(draftOf(next));
            onSaved(next);
          }
          setSaved(true);
        },
        (err: unknown) => {
          const fields = fieldErrorsOf(err, draft, t);
          if (fields === null) setSaveError(t(`${P}save-failed`));
          else setErrors(fields);
        },
      )
      .finally(() => setSaving(false));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      data-testid="briefing-settings-form"
    >
      <Form
        errorText={saveError ?? undefined}
        actions={
          <Button
            variant="primary"
            formAction="submit"
            loading={saving}
            data-testid="briefing-settings-save"
          >
            {t(`${P}save`)}
          </Button>
        }
      >
        <SpaceBetween size="m">
          <FormField label={t(`${P}field.profileName`)} errorText={errors.profileName}>
            <Input
              value={draft.profileName}
              onChange={({ detail }) => change('profileName', detail.value)}
              autoComplete={false}
              data-testid="briefing-settings-profile"
            />
          </FormField>
          <FormField label={t(`${P}field.region`)} errorText={errors.region}>
            <Input
              value={draft.region}
              onChange={({ detail }) => change('region', detail.value)}
              autoComplete={false}
              data-testid="briefing-settings-region"
            />
          </FormField>
          <FormField
            label={t(`${P}field.modelId`)}
            description={t(`${P}field.modelId.hint`)}
            errorText={errors.modelId}
          >
            <Autosuggest
              value={draft.modelId}
              options={OPTIONS}
              onChange={({ detail }) => change('modelId', detail.value)}
              enteredTextLabel={(value) => value}
              ariaLabel={t(`${P}field.modelId`)}
              data-testid="briefing-settings-model"
            />
          </FormField>
          <Box variant="small" data-testid="briefing-settings-guide">
            {t(`${P}guide`)}
          </Box>
          {saved && (
            <div role="status" data-testid="briefing-settings-saved">
              <StatusIndicator type="success">{t(`${P}saved`)}</StatusIndicator>
            </div>
          )}
        </SpaceBetween>
      </Form>
    </form>
  );
}

/** A 400 of the controls as its reason code (the controls module has the wordings). */
function controlsReasonOf(err: unknown): ControlsReason {
  if (!(err instanceof ApiClientError) || err.code !== 'INVALID_INPUT') return 'failed';
  const first = (err.details.fields as Array<{ reason?: unknown }> | undefined)?.[0]?.reason;
  if (first === 'not-positive' || first === 'empty') return first;
  return first === 'invalid' ? 'limit' : 'failed';
}

const isStale = (err: unknown): boolean =>
  err instanceof ApiClientError && err.status === 409 && err.details.reason === 'consent-stale';

/** U36: the controls module, loaded once through the door's loader (null until it is there). */
function useControls(load: BriefingSettingsPartProps['loadControls'] | undefined) {
  const [module, setModule] = useState<ControlsModule | null>(null);
  useEffect(() => {
    let active = true;
    load?.().then(
      (m) => {
        if (active) setModule(m);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [load]);
  return module;
}

function RealSettings({
  initial,
  loadControls,
}: {
  initial: RealView;
  loadControls: BriefingSettingsPartProps['loadControls'] | undefined;
}) {
  const [view, setView] = useState(initial);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const controls = useControls(loadControls);
  const adopt = (next: BriefingSettingsView) => {
    if (!next.sampleMode) setView(next);
  };
  const put = (update: BriefingSettingsUpdate): Promise<ControlsReason | null> =>
    saveBriefingSettings(update).then((next) => {
      adopt(next);
      return null;
    }, controlsReasonOf);
  const accept = () => {
    if (ask === null) return;
    setSaving(true);
    setFailed(false);
    const consentFor = { ...ask.recipient, packSchemaVersion: view.packSchemaVersion ?? 0 };
    saveBriefingSettings({ ...ask.update, consentAccepted: true, consentFor })
      .then(
        (next) => {
          adopt(next);
          setAsk(null);
        },
        async (err: unknown) => {
          if (!isStale(err)) {
            setFailed(true);
            return;
          }
          // BR362.1: another tab changed the values - show the modal again with the new ones.
          const fresh = await fetchBriefingSettings();
          if (fresh.sampleMode) return;
          setView(fresh);
          setAsk(ask.saved ? { ...ask, recipient: draftOf(fresh) } : ask);
        },
      )
      .finally(() => setSaving(false));
  };
  const open = (next: Ask) => {
    setFailed(false);
    setAsk(next);
  };
  const renew = () => open({ recipient: draftOf(view), update: { enabled: true }, saved: true });
  return (
    <SpaceBetween size="l">
      {controls !== null && <controls.BriefingControls view={view} onPut={put} onAsk={renew} />}
      <SettingsForm view={view} onSaved={adopt} onAsk={open} />
      {ask !== null && controls !== null && (
        <controls.ConsentModal
          visible
          recipient={{ ...ask.recipient, modelName: modelLabel(ask.recipient.modelId) }}
          periodLimit={view.periodLimit ?? 20}
          saving={saving}
          failed={failed}
          onAccept={accept}
          onDismiss={() => setAsk(null)}
        />
      )}
    </SpaceBetween>
  );
}

export function BriefingSettingsPart({ loadControls }: Partial<BriefingSettingsPartProps>) {
  const t = useSettingsT();
  const [attempt, setAttempt] = useState(0);
  const loaded = useSettings(attempt);
  let body;
  if (loaded.kind === 'loading') {
    body = (
      <Box aria-live="polite" data-testid="briefing-settings-loading">
        {t(`${P}loading`)}
      </Box>
    );
  } else if (loaded.kind === 'failed') {
    body = (
      <SpaceBetween size="xs" direction="horizontal" alignItems="center">
        <Box data-testid="briefing-settings-load-failed">{t(`${P}load-failed`)}</Box>
        <Button onClick={() => setAttempt((n) => n + 1)}>{t(`${P}retry`)}</Button>
      </SpaceBetween>
    );
  } else if (loaded.view.sampleMode) {
    body = <Box data-testid="briefing-settings-sample">{t(`${P}sample`)}</Box>;
  } else {
    const { view } = loaded;
    body = (
      <RealSettings
        key={`${view.profileName}|${view.region}|${view.modelId}`}
        initial={view}
        loadControls={loadControls}
      />
    );
  }
  return (
    <div id="briefing" data-testid="briefing-settings">
      <Container
        header={
          <Header variant="h2" description={t(`${P}description`)}>
            {t(`${P}title`)}
          </Header>
        }
      >
        {body}
      </Container>
    </div>
  );
}
