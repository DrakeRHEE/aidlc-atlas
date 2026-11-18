// U36 briefing controls (rules.md BR361.5, BR362.4, BR366.6; requester decision 2026-11-17 A: a
// radio group instead of a toggle, and one lazy chunk; nfr-design performance-design.md PD-4 with
// its change line; logical-components.md LC-20, LC-21), in the lazy `briefing-controls` chunk with
// the consent modal. The settings part loads this module once through the entry door's
// `loadBriefingControls = () => import('./BriefingControls.tsx')` (settings/boundary.tsx) and uses
// both of its parts - these controls and the re-exported ConsentModal. No other settings file is
// imported here except types; the view and the two actions come in as properties. The wording
// keys keep the `u11.briefing-consent.` prefix of consent-messages.ts (the chunk was renamed
// `briefing-controls` later; the keys did not need to move).
//   - the switch: a radio group "꺼짐 / 켜짐 (바깥 모델로 보냄)" named "브리핑 생성";
//   - the period count limit (a whole number 1-200) with [상한 저장], each refusal under it;
//   - '기간: 최근 {days}일' (read only) and the consent line - '동의함 · {시각}', or
//     '다시 동의 필요 — {바뀐 것}' with [다시 동의].
// Choosing "켜짐" without a valid consent and [다시 동의] ask for the consent modal (onAsk); every
// other change is one PUT (onPut), whose answer is a refusal reason or null. React text only.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import FormField from '@cloudscape-design/components/form-field';
import Input from '@cloudscape-design/components/input';
import RadioGroup from '@cloudscape-design/components/radio-group';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useState } from 'react';
import type {
  BriefingSettingsUpdate,
  BriefingSettingsView,
} from '../../../shared/contracts/index.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { formatDateTime } from '../../app-shell/visual/index.ts';
import { useConsentT } from './consent-messages.ts';

export { ConsentModal } from './ConsentModal.tsx';

const P = 'u11.briefing-consent.';

/** Why a controls PUT was refused (the settings part maps a 400 to one of these). */
export type ControlsReason = 'not-positive' | 'empty' | 'limit' | 'failed';

export interface BriefingControlsProps {
  readonly view: Extract<BriefingSettingsView, { sampleMode: false }>;
  onPut(update: BriefingSettingsUpdate): Promise<ControlsReason | null>;
  /** Opens the consent modal for the saved recipient (switching on, [다시 동의]). */
  onAsk(): void;
}

/** BR366.6: the draft as a whole number 1-200, or why it is not. */
export function limitOf(text: string): number | ControlsReason {
  const n = Number(text);
  if (text.trim() === '' || !Number.isInteger(n)) return 'limit';
  if (n < 1) return 'not-positive';
  return n > 200 ? 'limit' : n;
}

export function BriefingControls({ view, onPut, onAsk }: BriefingControlsProps) {
  const t = useConsentT();
  const { lang } = useShell();
  const [limit, setLimit] = useState(String(view.periodLimit ?? 20));
  const [error, setError] = useState<ControlsReason | null>(null);
  const consent = view.consent;
  const show = (reason: ControlsReason | null) => setError(reason);
  const choose = (on: boolean) => {
    if (on && consent?.state !== 'valid') onAsk();
    else void onPut({ enabled: on }).then(show);
  };
  const saveLimit = () => {
    const n = limitOf(limit);
    if (typeof n === 'string') show(n);
    else void onPut({ periodLimit: n }).then(show);
  };
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <SpaceBetween size="s">
      <FormField label={t(`${P}switch`)}>
        <RadioGroup
          value={view.enabled === true ? 'on' : 'off'}
          onChange={({ detail }) => choose(detail.value === 'on')}
          ariaLabel={t(`${P}switch`)}
          items={[
            { value: 'off', label: t(`${P}switch.off`) },
            { value: 'on', label: t(`${P}switch.on`) },
          ]}
          data-testid="briefing-settings-switch"
        />
      </FormField>
      <FormField
        label={t(`${P}limit`)}
        errorText={
          error === null ? undefined : t(error === 'failed' ? `${P}failed` : `${P}reason.${error}`)
        }
      >
        <SpaceBetween direction="horizontal" size="xs">
          <Input
            type="number"
            value={limit}
            onChange={({ detail }) => {
              setLimit(detail.value);
              setError(null);
            }}
            ariaLabel={t(`${P}limit`)}
            data-testid="briefing-settings-limit"
          />
          <Button onClick={saveLimit} data-testid="briefing-settings-limit-save">
            {t(`${P}limit.save`)}
          </Button>
        </SpaceBetween>
      </FormField>
      <Box data-testid="briefing-settings-period">
        {t(`${P}period`, { days: view.periodDays ?? 1 })}
      </Box>
      {consent?.state === 'valid' && consent.consentedAt !== undefined && (
        <Box data-testid="briefing-settings-consent">
          {t(`${P}consent.valid`, { time: formatDateTime(consent.consentedAt, lang, zone) })}
        </Box>
      )}
      {consent?.state === 'needs-renewal' && (
        <SpaceBetween direction="horizontal" size="xs" alignItems="center">
          <Box data-testid="briefing-settings-consent">
            {t(`${P}consent.renew`, {
              changed: (consent.changed ?? []).map((f) => t(`${P}changed.${f}`)).join(', '),
            })}
          </Box>
          <Button onClick={onAsk} data-testid="briefing-settings-renew">
            {t(`${P}consent.again`)}
          </Button>
        </SpaceBetween>
      )}
    </SpaceBetween>
  );
}
