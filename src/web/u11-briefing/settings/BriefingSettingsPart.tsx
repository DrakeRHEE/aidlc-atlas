// U35 settings briefing part (BR357.3, BR355.1-BR355.3, AC4.3.1, AC4.3.2, AC4.3.5; Q3 A; C53), in
// the lazy `briefing-settings` chunk. One container "브리핑" (id `briefing`, the target of the U32
// enable link) with three fields only - the profile name, the Region and the model (an input that
// suggests the known global profiles with their names) - no key or token field. Under them one
// guide line, [저장] (one PUT of the three values), each 400 reason under its own field (the
// default profile with its own wording) and a "saved" line. Sample mode has no settings: one line.
// Saving starts no call; U36 adds the switch and the consent to this container (BR352.3).
// Every text is a React text child; no new CSS value.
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
  type BriefingSettingsView,
} from '../../../shared/contracts/index.ts';
import { MODEL_SUGGESTIONS } from '../../../shared/briefing-models.ts';
import { ApiClientError } from '../../api/client.ts';
import type { Translate } from '../../app-shell/messages.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { fetchBriefingSettings, saveBriefingSettings } from './api.ts';
import { useSettingsT } from './settings-messages.ts';

type Draft = Record<BriefingSettingsField, string>;
type FieldErrors = Partial<Record<BriefingSettingsField, string>>;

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

function SettingsForm({ view }: { view: Extract<BriefingSettingsView, { sampleMode: false }> }) {
  const t = useSettingsT();
  const [draft, setDraft] = useState<Draft>({
    profileName: view.profileName,
    region: view.region,
    modelId: view.modelId,
  });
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
    setSaving(true);
    setSaved(false);
    setSaveError(null);
    setErrors({});
    saveBriefingSettings(draft)
      .then(
        (next) => {
          if (!next.sampleMode) {
            setDraft({ profileName: next.profileName, region: next.region, modelId: next.modelId });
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

export function BriefingSettingsPart() {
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
    body = <SettingsForm key={`${view.profileName}|${view.region}|${view.modelId}`} view={view} />;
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
