// U35 settings briefing part (BR357.3, BR355.1-BR355.3, AC4.3.1, AC4.3.2, AC4.3.5; Q3 A; C53), in
// the lazy `briefing-settings` chunk. One container "브리핑" (id `briefing`, the target of the U32
// enable link) - the profile name, the Region and the model (an input that suggests the known
// global profiles with their names) - no key or token field, one guide line, each 400 reason
// under its own field (the default profile with its own wording) and a "saved" line. Sample mode
// has no settings: one line. Every text is a React text child; no new CSS value.
// U36 (BR361.5, BR362.3, BR362.4, BR363.3, BR366.6; LC-20): in real mode the part loads the
// `briefing-controls` module once through the door's loader; switching on without a valid
// consent, [다시 동의] and saving another recipient while on open that module's consent modal
// first; [동의하고 켜기] sends the one PUT with consentAccepted and the recipient the modal showed
// (consentFor); a 409 consent-stale asks the settings again and shows the modal with the new
// values.
// U42 (rules.md BR425.1, BR425.3, requester FD Q1 A, Q2 A; security-design.md SD-1, SD-3;
// performance-design.md PD-2, PD-3; logical-components.md LC-9): one form owns every value -
// profile, Region, model and the count limit - and draws the module's parts in the order switch,
// profile, Region, model, limit, consent line, [저장]. [저장] checks the limit, asks the consent
// modal first when it changes the recipient while on (needsConsent), and sends one PUT of what
// changed: the three recipient fields together when any of them changed, the limit when it
// changed. Switching on is "agree to the values shown and save them": the modal shows the form's
// values and the same PUT carries them with the switch. Switching off sends {enabled: false}
// only; unsaved edits stay in the form. Every 400 field reason shows under its input together;
// a 409 consent-stale shows the modal again with the new values, a 409 consent-required opens
// it. The module loads in three states: loading (a line in its place, [저장] off), loaded, and
// failed (a notice with [다시 시도], then a reload hint; [저장] still saves the recipient without
// the limit, except a recipient change while on, which needs the modal). Values of the module
// are used through the loaded module object only - this file imports its types alone (SD-3).
// Each input sits in the visual-kit FieldWidth (480 px).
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
import { FieldWidth } from '../../app-shell/visual/index.ts';
import { fetchBriefingSettings, saveBriefingSettings } from './api.ts';
import type { BriefingSettingsPartProps } from './boundary.tsx';
import type { ConsentAction, LimitReason } from './BriefingControls.tsx';
import { useSettingsT } from './settings-messages.ts';

type ControlsModule = Awaited<ReturnType<BriefingSettingsPartProps['loadControls']>>;

type FormKey = BriefingSettingsField | 'periodLimit';
type FormValues = Record<FormKey, string>;
type FieldErrors = Partial<Record<BriefingSettingsField, string>> & {
  periodLimit?: LimitReason;
};
type RealView = Extract<BriefingSettingsView, { sampleMode: false }>;
type Action = ConsentAction;

const P = 'u11.briefing-settings.';
const REASONS: readonly unknown[] = [
  'invalid',
  'unknown-region',
  'invalid-model',
  'secret-like',
  'empty',
  'not-positive',
];
const OPTIONS = MODEL_SUGGESTIONS.map((s) => ({ value: s.value, description: s.label }));
const KEYS: readonly FormKey[] = [...BRIEFING_SETTINGS_FIELDS, 'periodLimit'];

/**
 * C53 400 details.fields[] as the errors under the four inputs (BR357.3, BR425.3, SD-1): the
 * recipient fields get their wordings (the default profile and the empty one their own), the
 * limit gets the reason code its field words.
 */
function fieldErrorsOf(err: unknown, form: FormValues, t: Translate): FieldErrors | null {
  if (!(err instanceof ApiClientError) || err.code !== 'INVALID_INPUT') return null;
  const fields = Array.isArray(err.details.fields) ? err.details.fields : [];
  const errors: FieldErrors = {};
  for (const { field, reason } of fields as Array<{
    field: BriefingSettingsField;
    reason: string;
  }>) {
    if (!REASONS.includes(reason)) continue;
    if ((field as string) === 'periodLimit') {
      errors.periodLimit = reason === 'not-positive' ? reason : 'limit';
    } else if (BRIEFING_SETTINGS_FIELDS.includes(field)) {
      const isDefault =
        field === 'profileName' && reason === 'invalid' && form.profileName.trim() === 'default';
      errors[field] = t(`${P}reason.${isDefault ? 'default' : reason}`);
    }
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

const formOf = (v: RealView): FormValues => ({
  profileName: v.profileName,
  region: v.region,
  modelId: v.modelId,
  periodLimit: String(v.periodLimit ?? 20),
});

type Controls =
  | { readonly kind: 'loading' }
  | { readonly kind: 'loaded'; readonly module: ControlsModule }
  | { readonly kind: 'failed' };

/**
 * PD-3: the controls module in three states, and how many times [다시 시도] was pressed; each
 * press loads again through the door.
 */
function useControls(load: BriefingSettingsPartProps['loadControls'] | undefined) {
  const [tries, setTries] = useState(0);
  const [state, setState] = useState<Controls>({ kind: load ? 'loading' : 'failed' });
  useEffect(() => {
    let active = true;
    load?.().then(
      (module) => active && setState({ kind: 'loaded', module }),
      () => active && setState({ kind: 'failed' }),
    );
    return () => {
      active = false;
    };
  }, [load, tries]);
  const retry = () => {
    if (!load) return;
    setState({ kind: 'loading' });
    setTries(tries + 1);
  };
  return [state, retry, tries] as const;
}

function RealSettings({
  initial,
  loadControls,
}: {
  initial: RealView;
  loadControls: BriefingSettingsPartProps['loadControls'] | undefined;
}) {
  const t = useSettingsT();
  const [view, setView] = useState(initial);
  const [form, setForm] = useState(() => formOf(initial));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [ask, setAsk] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [modalFailed, setModalFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [controls, retry, tries] = useControls(loadControls);
  const c = controls.kind === 'loaded' ? controls.module : null;
  const changed = BRIEFING_SETTINGS_FIELDS.some((f) => form[f] !== view[f]);

  const change = (key: FormKey, value: string): void => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setSaved(false);
  };

  /** The answer's values into the view; a form value takes it when it was sent or not edited. */
  const adopt = (next: BriefingSettingsView, sent: BriefingSettingsUpdate): void => {
    if (next.sampleMode) return;
    const before = formOf(view);
    const after = formOf(next);
    setForm((f) => {
      for (const k of KEYS) if (!(k in sent) && f[k] !== before[k]) after[k] = f[k];
      return after;
    });
    setView(next);
  };

  const open = (action: Action): void => {
    setModalFailed(false);
    setAsk(action);
  };

  const send = (body: BriefingSettingsUpdate, action: Action | null): void => {
    setBusy(true);
    setSaved(false);
    setNote(null);
    setModalFailed(false);
    setErrors({});
    saveBriefingSettings(body)
      .then(
        (next) => {
          adopt(next, body);
          setAsk(null);
          if (action === 'save') setSaved(true);
        },
        async (err: unknown) => {
          const fields = fieldErrorsOf(err, form, t);
          if (fields !== null) {
            setAsk(null);
            setErrors(fields);
            return;
          }
          // A 409 has details.reason; anything else ends as the save failure line (catch).
          const conflict = err as ApiClientError;
          const reason = conflict.status === 409 && conflict.details.reason;
          if (action === null) throw err;
          if (reason === 'consent-stale') {
            // BR362.1: another tab changed the values - show the modal again with the new ones.
            adopt(await fetchBriefingSettings(), {});
            open(action);
          } else if (reason === 'consent-required' && c) open(action);
          else if (body.consentAccepted) setModalFailed(true);
          else throw err;
        },
      )
      .catch(() => setNote(t(`${P}save-failed`)))
      .finally(() => setBusy(false));
  };

  /** Switching on, [저장] or the modal's [동의하고 켜기] (SD-1; the plan comes from the module). */
  const run = (action: Action, consent = false): void => {
    if (busy) return;
    if (c === null) {
      // PD-3: without the module [저장] sends the recipient only, and not a change of the
      // consent's recipient while on (that needs the modal, which is in the module).
      const { periodLimit: _limit, ...recipient } = form;
      if (view.enabled === true && changed) setNote(t(`${P}controls.recipient`));
      else send(changed ? recipient : {}, action);
      return;
    }
    const plan = c.planOf(action, form, view, consent);
    if (plan.kind === 'limit') setErrors((e) => ({ ...e, periodLimit: plan.reason }));
    else if (plan.kind === 'ask') open(action);
    else send(plan.body, action);
  };

  let controlsPlace;
  if (c !== null) {
    controlsPlace = (
      <c.BriefingSwitch
        on={view.enabled === true}
        onChoose={(on) => (on ? run('enable') : busy || send({ enabled: false }, null))}
      />
    );
  } else if (controls.kind === 'loading') {
    controlsPlace = <Box data-testid="briefing-settings-controls-loading">{t(`${P}loading`)}</Box>;
  } else {
    controlsPlace = (
      <SpaceBetween size="xs" direction="horizontal" alignItems="center">
        <Box data-testid="briefing-settings-controls-failed">
          {t(tries > 0 ? `${P}controls.reload` : 'u2.lazy.failed')}
        </Box>
        <Button formAction="none" onClick={retry} data-testid="briefing-settings-controls-retry">
          {t(`${P}retry`)}
        </Button>
      </SpaceBetween>
    );
  }

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run('save');
        }}
        aria-busy={controls.kind === 'loading'}
        data-testid="briefing-settings-form"
      >
        <Form
          errorText={note ?? undefined}
          actions={
            <Button
              variant="primary"
              formAction="submit"
              loading={busy}
              disabled={controls.kind === 'loading'}
              data-testid="briefing-settings-save"
            >
              {t(`${P}save`)}
            </Button>
          }
        >
          <SpaceBetween size="m">
            {controlsPlace}
            <FormField label={t(`${P}field.profileName`)} errorText={errors.profileName}>
              <FieldWidth>
                <Input
                  value={form.profileName}
                  onChange={({ detail }) => change('profileName', detail.value)}
                  autoComplete={false}
                  data-testid="briefing-settings-profile"
                />
              </FieldWidth>
            </FormField>
            <FormField label={t(`${P}field.region`)} errorText={errors.region}>
              <FieldWidth>
                <Input
                  value={form.region}
                  onChange={({ detail }) => change('region', detail.value)}
                  autoComplete={false}
                  data-testid="briefing-settings-region"
                />
              </FieldWidth>
            </FormField>
            <FormField
              label={t(`${P}field.modelId`)}
              description={t(`${P}field.modelId.hint`)}
              errorText={errors.modelId}
            >
              <FieldWidth>
                <Autosuggest
                  value={form.modelId}
                  options={OPTIONS}
                  onChange={({ detail }) => change('modelId', detail.value)}
                  enteredTextLabel={(value) => value}
                  ariaLabel={t(`${P}field.modelId`)}
                  data-testid="briefing-settings-model"
                />
              </FieldWidth>
            </FormField>
            {c !== null && (
              <c.PeriodLimitField
                value={form.periodLimit}
                onChange={(value) => change('periodLimit', value)}
                error={errors.periodLimit}
                days={view.periodDays ?? 1}
              />
            )}
            {c !== null && <c.ConsentLine consent={view.consent} onRenew={() => run('renew')} />}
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
      {ask !== null && c !== null && (
        <c.ConsentAsk
          action={ask}
          form={form}
          view={view}
          modelName={modelLabel}
          saving={busy}
          failed={modalFailed}
          onAccept={() => run(ask, true)}
          onDismiss={() => setAsk(null)}
        />
      )}
    </>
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
