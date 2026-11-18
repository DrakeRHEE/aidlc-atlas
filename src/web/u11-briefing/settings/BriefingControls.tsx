// U36 briefing controls (rules.md BR361.5, BR362.4, BR366.6; requester decision 2026-11-17 A: a
// radio group instead of a toggle, and one lazy chunk; nfr-design performance-design.md PD-4 with
// its change line; logical-components.md LC-20, LC-21), in the lazy `briefing-controls` chunk with
// the consent modal. The settings part loads this module once through the entry door's
// `loadBriefingControls` (settings/boundary.tsx). No other settings file is imported here except
// types; values and actions come in as properties. The wording keys keep the
// `u11.briefing-consent.` prefix of consent-messages.ts.
// U42 (rules.md BR425.3, requester FD Q2 A; security-design.md SD-1; performance-design.md PD-2;
// logical-components.md LC-10): instead of one block with its own [상한 저장], the module exports
// the parts the settings part's one form draws in order - the switch, the count limit field, the
// consent line and the consent modal - plus the limit check and the consent judgement. The
// settings part owns the form values (the limit too), the PUT and every error; one [저장] saves
// the profile, Region, model and limit together.
//   - BriefingSwitch: a radio group "꺼짐 / 켜짐 (바깥 모델로 보냄)" named "브리핑 생성";
//   - PeriodLimitField: the count limit (a whole number 1-200) with '기간: 최근 {days}일' beside
//     it and its refusal under it - the part passes the reason code, this field has the words;
//   - ConsentLine: '동의함 · {시각}', or '다시 동의 필요 — {바뀐 것}' with [다시 동의].
// React text only.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import FormField from '@cloudscape-design/components/form-field';
import Input from '@cloudscape-design/components/input';
import RadioGroup from '@cloudscape-design/components/radio-group';
import SpaceBetween from '@cloudscape-design/components/space-between';
import type {
  BriefingConsentState,
  BriefingConsentView,
  BriefingSettingsUpdate,
  BriefingSettingsView,
} from '../../../shared/contracts/index.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { FieldWidth, formatDateTime } from '../../app-shell/visual/index.ts';
import { useConsentT } from './consent-messages.ts';
import { ConsentModal } from './ConsentModal.tsx';

export { ConsentModal };

const P = 'u11.briefing-consent.';

/** Why a count limit is refused (limitOf, or a 400 of periodLimit mapped by the settings part). */
export type LimitReason = 'not-positive' | 'limit';

/** The settings part's form values (it owns them; the limit is the typed text). */
export interface BriefingForm {
  readonly profileName: string;
  readonly region: string;
  readonly modelId: string;
  readonly periodLimit: string;
}

type RealView = Extract<BriefingSettingsView, { sampleMode: false }>;

/** What the consent modal is opened for: switching on, [저장], or [다시 동의]. */
export type ConsentAction = 'enable' | 'save' | 'renew';

/** What one action does: show a limit refusal, open the consent modal first, or send one PUT. */
export type SavePlan =
  | { readonly kind: 'limit'; readonly reason: LimitReason }
  | { readonly kind: 'ask' }
  | { readonly kind: 'send'; readonly body: BriefingSettingsUpdate };

/**
 * The recipient a consent is for: the saved one for [다시 동의], else the form's - trimmed, as
 * the server saves it, so the modal, consentFor and the body carry the same letters (review R-01).
 */
function recipientOf(action: ConsentAction, form: BriefingForm, view: RealView) {
  const from = action === 'renew' ? view : form;
  return {
    profileName: from.profileName.trim(),
    region: from.region.trim(),
    modelId: from.modelId.trim(),
  };
}

/** BR366.6: the draft as a whole number 1-200, or why it is not. */
export function limitOf(text: string): number | LimitReason {
  const n = Number(text);
  if (text.trim() === '' || !Number.isInteger(n)) return 'limit';
  if (n < 1) return 'not-positive';
  return n > 200 ? 'limit' : n;
}

export interface ConsentQuestion {
  /** 'enable': the switch goes on; 'save': [저장]. */
  readonly action: 'enable' | 'save';
  /** The saved switch (GET). */
  readonly enabled: boolean;
  /** The GET consent state - the server already weighed the fact pack version into it. */
  readonly consentState: BriefingConsentState;
  /** The form's profile, Region or model differs from the saved one, letter for letter. */
  readonly recipientChanged: boolean;
}

/**
 * SD-1 (U36 BR361.2, BR362.3): whether the consent modal comes first. Switching on needs a valid
 * consent of the recipient the form shows; [저장] needs one only when it changes the recipient
 * while on (a limit-only save, even in needs-renewal, and every save while off go straight).
 */
export function needsConsent(q: ConsentQuestion): boolean {
  if (q.action === 'enable') return q.consentState !== 'valid' || q.recipientChanged;
  return q.enabled && q.recipientChanged;
}

/**
 * BR425.3, SD-1 (performance-design.md PD-2, the default move): the one PUT of an action. The
 * limit is checked first; the body carries the switch for switching on and [다시 동의], the three
 * recipient fields together when any of them changed, and the limit when it changed. With
 * `consent` ([동의하고 켜기]) it adds consentAccepted and the recipient the modal showed.
 */
export function planOf(
  action: ConsentAction,
  form: BriefingForm,
  view: RealView,
  consent: boolean,
): SavePlan {
  let limit: number | null = null;
  if (action !== 'renew') {
    const n = limitOf(form.periodLimit);
    if (typeof n === 'string') return { kind: 'limit', reason: n };
    limit = n;
  }
  const typed = recipientOf('save', form, view);
  const recipientChanged =
    typed.profileName !== view.profileName ||
    typed.region !== view.region ||
    typed.modelId !== view.modelId;
  const body: BriefingSettingsUpdate = {
    ...(action === 'save' ? {} : { enabled: true }),
    ...(action !== 'renew' && recipientChanged ? typed : {}),
    ...(limit !== null && limit !== (view.periodLimit ?? 20) ? { periodLimit: limit } : {}),
  };
  if (consent) {
    const consentFor = {
      ...recipientOf(action, form, view),
      packSchemaVersion: view.packSchemaVersion ?? 0,
    };
    return { kind: 'send', body: { ...body, consentAccepted: true, consentFor } };
  }
  const ask =
    action === 'renew' ||
    needsConsent({
      action,
      enabled: view.enabled === true,
      consentState: view.consent?.state ?? 'none',
      recipientChanged,
    });
  return ask ? { kind: 'ask' } : { kind: 'send', body };
}

export interface ConsentAskProps {
  readonly action: ConsentAction;
  readonly form: BriefingForm;
  readonly view: RealView;
  /** The model id -> display name lookup (the settings part has the name table). */
  modelName(modelId: string): string;
  readonly saving: boolean;
  readonly failed: boolean;
  onAccept(): void;
  onDismiss(): void;
}

/** The consent modal of an action: the recipient and the limit it consents to (SD-1). */
export function ConsentAsk({ action, form, view, modelName, ...rest }: ConsentAskProps) {
  const recipient = recipientOf(action, form, view);
  return (
    <ConsentModal
      visible
      recipient={{ ...recipient, modelName: modelName(recipient.modelId) }}
      periodLimit={action === 'renew' ? (view.periodLimit ?? 20) : Number(form.periodLimit)}
      {...rest}
    />
  );
}

export interface BriefingSwitchProps {
  /** The saved switch. */
  readonly on: boolean;
  /** Applied at once by the settings part (on: limit check, consent, PUT; off: one PUT). */
  onChoose(on: boolean): void;
}

export function BriefingSwitch({ on, onChoose }: BriefingSwitchProps) {
  const t = useConsentT();
  return (
    <FormField label={t(`${P}switch`)}>
      <RadioGroup
        value={on ? 'on' : 'off'}
        onChange={({ detail }) => onChoose(detail.value === 'on')}
        ariaLabel={t(`${P}switch`)}
        items={[
          { value: 'off', label: t(`${P}switch.off`) },
          { value: 'on', label: t(`${P}switch.on`) },
        ]}
        data-testid="briefing-settings-switch"
      />
    </FormField>
  );
}

export interface PeriodLimitFieldProps {
  readonly value: string;
  onChange(value: string): void;
  /** The refusal to show under the field, if any. */
  readonly error?: LimitReason;
  /** The period in days ('기간: 최근 {days}일'). */
  readonly days: number;
}

export function PeriodLimitField({ value, onChange, error, days }: PeriodLimitFieldProps) {
  const t = useConsentT();
  return (
    <FormField
      label={t(`${P}limit`)}
      errorText={error === undefined ? undefined : t(`${P}reason.${error}`)}
      secondaryControl={
        <Box padding={{ top: 'xxs' }} data-testid="briefing-settings-period">
          {t(`${P}period`, { days })}
        </Box>
      }
    >
      <FieldWidth>
        <Input
          type="number"
          value={value}
          onChange={({ detail }) => onChange(detail.value)}
          ariaLabel={t(`${P}limit`)}
          data-testid="briefing-settings-limit"
        />
      </FieldWidth>
    </FormField>
  );
}

export interface ConsentLineProps {
  readonly consent: BriefingConsentView | undefined;
  /** Opens the consent modal for the saved recipient ([다시 동의]). */
  onRenew(): void;
}

export function ConsentLine({ consent, onRenew }: ConsentLineProps) {
  const t = useConsentT();
  const { lang } = useShell();
  if (consent?.state === 'valid' && consent.consentedAt !== undefined) {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return (
      <Box data-testid="briefing-settings-consent">
        {t(`${P}consent.valid`, { time: formatDateTime(consent.consentedAt, lang, zone) })}
      </Box>
    );
  }
  if (consent?.state !== 'needs-renewal') return null;
  return (
    <SpaceBetween direction="horizontal" size="xs" alignItems="center">
      <Box data-testid="briefing-settings-consent">
        {t(`${P}consent.renew`, {
          changed: (consent.changed ?? []).map((f) => t(`${P}changed.${f}`)).join(', '),
        })}
      </Box>
      <Button formAction="none" onClick={onRenew} data-testid="briefing-settings-renew">
        {t(`${P}consent.again`)}
      </Button>
    </SpaceBetween>
  );
}
