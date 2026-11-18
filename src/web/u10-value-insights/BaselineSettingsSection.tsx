// U24 settings section "조직 기준선" (BR224.1-BR224.2, BR227.1; US2.1; AC2.1.1-AC2.1.3,
// AC2.2.3): the engineer hourly rate with a currency picked from a list (USD, KRW - no free
// text) and the traditional hours per top FR. The current values come from GET /value/baseline
// (inputs disabled while they load). A value that is empty, zero, negative or not a number
// shows "양수 숫자를 입력하세요" after the field is left and keeps [저장] disabled - this is help
// for the person only; the server (C41 400) is the boundary. Saving is one PUT: the button is
// disabled while it runs, a failure keeps every typed value and re-enables it with an inline
// error (ko / en, no shell notice), a success shows the saved values and invalidates the value
// cache so the dashboard's savings card asks again (NFR1.242). [절감 추정 카드 보기 →] opens
// the dashboard, where the card lives.
// U42 (BR425.1, requester FD Q1 A): the rate, currency and hours inputs sit in the visual-kit
// FieldWidth (480 px); [저장] stays the one Form action.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Form from '@cloudscape-design/components/form';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import Link from '@cloudscape-design/components/link';
import Select from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import { useEffect, useState } from 'react';
import {
  BASELINE_CURRENCIES,
  type BaselineCurrency,
  type BaselineData,
} from '../../shared/contracts/index.ts';
import { ApiClientError } from '../api/client.ts';
import type { Translate } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { FieldWidth } from '../app-shell/visual/index.ts';
import { PlaceSkeleton } from './boundary.tsx';
// The settings wordings load with this chunk, not the entry (part-messages.ts).
import { usePartT } from './part-messages.ts';
import { fetchBaseline, invalidateValueInsights, saveBaseline } from './use-value-insights.ts';

type Field = 'hourlyRate' | 'currency' | 'hoursPerTopFr';
type FieldErrors = Partial<Record<Field, string>>;

const DASHBOARD_PATH = '/';

/** BR224.1: a positive finite number written by the person (help only; the server decides). */
export function isPositiveNumber(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed === '') return false;
  const value = Number(trimmed);
  return Number.isFinite(value) && value > 0;
}

const isCurrency = (value: unknown): value is BaselineCurrency =>
  (BASELINE_CURRENCIES as readonly unknown[]).includes(value);

/** C41 400 details.fields[] as field errors; null when the answer names no known field. */
function serverFieldErrors(err: unknown, t: Translate): FieldErrors | null {
  if (!(err instanceof ApiClientError) || err.code !== 'INVALID_INPUT') return null;
  const fields = Array.isArray(err.details.fields) ? err.details.fields : [];
  const errors: FieldErrors = {};
  for (const entry of fields as Array<{ field?: unknown; reason?: unknown }>) {
    if (entry?.field === 'hourlyRate' || entry?.field === 'hoursPerTopFr') {
      errors[entry.field] = t('u10.value.baseline.invalid');
    } else if (entry?.field === 'currency') {
      errors.currency = t('u10.value.baseline.unknownCurrency');
    }
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

interface Draft {
  readonly hourlyRate: string;
  readonly currency: BaselineCurrency;
  readonly hoursPerTopFr: string;
}

const EMPTY_DRAFT: Draft = { hourlyRate: '', currency: 'USD', hoursPerTopFr: '' };

const draftOf = (data: BaselineData): Draft =>
  data.set
    ? {
        hourlyRate: String(data.hourlyRate ?? ''),
        currency: isCurrency(data.currency) ? data.currency : 'USD',
        hoursPerTopFr: String(data.hoursPerTopFr ?? ''),
      }
    : EMPTY_DRAFT;

/** GET /value/baseline again whenever the snapshot (and so the data mode) changes. */
function useSavedBaseline(setDraft: (draft: Draft) => void) {
  const { dataVersion } = useShell();
  // The version each answer belongs to: loading is "no answer for the current version yet".
  const [settled, setSettled] = useState<{ version: number; failed: boolean } | null>(null);
  useEffect(() => {
    let active = true;
    fetchBaseline().then(
      (data) => {
        if (!active) return;
        setDraft(draftOf(data));
        setSettled({ version: dataVersion, failed: false });
      },
      () => {
        if (active) setSettled({ version: dataVersion, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [dataVersion, setDraft]);
  const current = settled !== null && settled.version === dataVersion ? settled : null;
  return { loading: current === null, loadFailed: current?.failed === true };
}

export function BaselineSettingsSection() {
  const t = usePartT();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const { loading, loadFailed } = useSavedBaseline(setDraft);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const invalid = t('u10.value.baseline.invalid');
  const fieldError = (field: 'hourlyRate' | 'hoursPerTopFr'): string | undefined =>
    serverErrors[field] ??
    (touched[field] && !isPositiveNumber(draft[field]) ? invalid : undefined);
  const valid = isPositiveNumber(draft.hourlyRate) && isPositiveNumber(draft.hoursPerTopFr);
  const canSave = !loading && !saving && valid && isCurrency(draft.currency);

  const change = (field: Field, value: string): void => {
    // A currency outside the list cannot be saved (isCurrency in canSave), so the cast is safe.
    setDraft((d) => ({ ...d, [field]: value }) as Draft);
    setServerErrors((e) => ({ ...e, [field]: undefined }));
    setSaved(false);
  };

  const submit = (): void => {
    if (!canSave) return;
    setSaving(true);
    setSaved(false);
    setSaveError(null);
    setServerErrors({});
    saveBaseline({
      hourlyRate: Number(draft.hourlyRate),
      currency: draft.currency,
      hoursPerTopFr: Number(draft.hoursPerTopFr),
    })
      .then(
        (data) => {
          setDraft(draftOf(data));
          setSaved(true);
          invalidateValueInsights();
        },
        (err: unknown) => {
          // The typed values stay; the button comes back (mockup 12, review R-07).
          setServerErrors(serverFieldErrors(err, t) ?? {});
          setSaveError(t('u10.value.baseline.saveFailed'));
        },
      )
      .finally(() => setSaving(false));
  };

  const currencyOptions = BASELINE_CURRENCIES.map((value) => ({
    value,
    label: t(`u10.value.baseline.currency.${value}`),
  }));

  return (
    <div data-testid="u10-baseline">
      <Container
        header={
          <Header variant="h2" description={t('u10.value.baseline.hint')}>
            {t('u10.value.baseline.title')}
          </Header>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          data-testid="u10-baseline-form"
        >
          <Form
            errorText={saveError ?? undefined}
            secondaryActions={
              <Link
                href={DASHBOARD_PATH}
                onFollow={followHandler(DASHBOARD_PATH)}
                data-testid="u10-baseline-to-card"
              >
                {t('u10.value.baseline.toCard')}
              </Link>
            }
            actions={
              <Button
                variant="primary"
                formAction="submit"
                disabled={!canSave}
                loading={saving}
                data-testid="u10-baseline-save"
              >
                {t('u10.value.baseline.save')}
              </Button>
            }
          >
            <SpaceBetween size="m">
              {loading && <PlaceSkeleton kind="line" />}
              {loadFailed && (
                <StatusIndicator type="warning">
                  <span data-testid="u10-baseline-load-failed">
                    {t('u10.value.baseline.loadFailed')}
                  </span>
                </StatusIndicator>
              )}
              <SpaceBetween size="m" direction="horizontal">
                <FormField
                  label={t('u10.value.baseline.rate')}
                  constraintText={t('u10.value.baseline.positiveOnly')}
                  errorText={fieldError('hourlyRate')}
                >
                  <FieldWidth>
                    <Input
                      type="number"
                      inputMode="decimal"
                      value={draft.hourlyRate}
                      disabled={loading}
                      onChange={(e) => change('hourlyRate', e.detail.value)}
                      onBlur={() => setTouched((s) => ({ ...s, hourlyRate: true }))}
                      data-testid="u10-baseline-rate"
                    />
                  </FieldWidth>
                </FormField>
                <FormField
                  label={t('u10.value.baseline.currency')}
                  errorText={serverErrors.currency}
                >
                  <FieldWidth>
                    <div data-testid="u10-baseline-currency">
                      <Select
                        selectedOption={
                          currencyOptions.find((o) => o.value === draft.currency) ?? null
                        }
                        options={currencyOptions}
                        disabled={loading}
                        onChange={(e) => change('currency', e.detail.selectedOption.value ?? '')}
                      />
                    </div>
                  </FieldWidth>
                </FormField>
              </SpaceBetween>
              <FormField
                label={t('u10.value.baseline.hours')}
                constraintText={t('u10.value.baseline.positiveOnly')}
                errorText={fieldError('hoursPerTopFr')}
              >
                <FieldWidth>
                  <Input
                    type="number"
                    inputMode="decimal"
                    value={draft.hoursPerTopFr}
                    disabled={loading}
                    onChange={(e) => change('hoursPerTopFr', e.detail.value)}
                    onBlur={() => setTouched((s) => ({ ...s, hoursPerTopFr: true }))}
                    data-testid="u10-baseline-hours"
                  />
                </FieldWidth>
              </FormField>
              {saved && (
                <Box color="text-status-success">
                  <span data-testid="u10-baseline-saved">{t('u10.value.baseline.saved')}</span>
                </Box>
              )}
            </SpaceBetween>
          </Form>
        </form>
      </Container>
    </div>
  );
}
