// Period choice of the report screen (BR61.1, W34): this week, last week, this month, last
// month (Monday weeks, calendar months) or custom dates. Preset dates use today in the
// server's time zone (meta.timeZone); the chosen dates and the zone are always written out,
// and the sample reference period says so.
import Box from '@cloudscape-design/components/box';
import DateRangePicker, {
  type DateRangePickerProps,
} from '@cloudscape-design/components/date-range-picker';
import FormField from '@cloudscape-design/components/form-field';
import SegmentedControl from '@cloudscape-design/components/segmented-control';
import SpaceBetween from '@cloudscape-design/components/space-between';
import {
  dateInZone,
  REPORT_PRESETS,
  reportPresetRange,
  type ReportPreset,
} from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';

export interface PeriodChoice {
  readonly preset: ReportPreset;
  readonly from: string;
  readonly to: string;
}

/** The dates of a preset at `nowMs` in the server's zone. */
export function presetDates(
  preset: Exclude<ReportPreset, 'custom'>,
  timeZone: string,
  nowMs: number,
): { from: string; to: string } {
  return reportPresetRange(preset, dateInZone(nowMs, timeZone));
}

export interface PeriodPickerProps {
  readonly preset: ReportPreset | null;
  readonly from: string | null;
  readonly to: string | null;
  readonly timeZone: string | null;
  /** The period is the sample reference period (BR61.1). */
  readonly sample: boolean;
  /** The server answered 400 for the period. */
  readonly invalid: boolean;
  /** The clock, read when a preset is chosen (tests may pass a fixed one); default Date.now. */
  readonly now?: () => number;
  onChange(choice: PeriodChoice): void;
}

export function PeriodPicker(props: PeriodPickerProps) {
  const t = useT();
  const { timeZone } = props;
  const custom = props.preset === 'custom';
  const range: DateRangePickerProps.Value | null =
    custom && props.from && props.to
      ? { type: 'absolute', startDate: props.from, endDate: props.to }
      : null;
  const choose = (preset: ReportPreset): void => {
    if (preset === 'custom') {
      if (props.from && props.to) props.onChange({ preset, from: props.from, to: props.to });
      return;
    }
    if (timeZone === null) return;
    // Today at the moment of the choice (a screen left open past midnight stays right).
    const nowMs = (props.now ?? Date.now)();
    props.onChange({ preset, ...presetDates(preset, timeZone, nowMs) });
  };
  return (
    <SpaceBetween size="xs">
      <FormField
        label={t('u8.period.label')}
        errorText={props.invalid ? t('u8.period.invalid') : undefined}
      >
        <div data-testid="u8-period">
          <SegmentedControl
            selectedId={props.preset}
            label={t('u8.period.label')}
            options={REPORT_PRESETS.map((id) => ({
              id,
              text: t(`u8.period.${id}`),
              disabled: timeZone === null,
            }))}
            onChange={({ detail }) => choose(detail.selectedId as ReportPreset)}
          />
        </div>
      </FormField>
      {custom && (
        <div data-testid="u8-range-picker">
          <DateRangePicker
            value={range}
            dateOnly
            rangeSelectorMode="absolute-only"
            relativeOptions={[]}
            placeholder={t('u8.period.placeholder')}
            isValidRange={(value) =>
              value?.type === 'absolute' && value.startDate > value.endDate
                ? { valid: false, errorMessage: t('u8.period.error') }
                : { valid: true }
            }
            onChange={({ detail }) => {
              const v = detail.value;
              if (v?.type !== 'absolute' || !v.startDate || !v.endDate) return;
              props.onChange({
                preset: 'custom',
                from: v.startDate.slice(0, 10),
                to: v.endDate.slice(0, 10),
              });
            }}
          />
        </div>
      )}
      {props.from && props.to && timeZone && (
        <Box variant="small" data-testid="u8-period-text">
          {t('u8.period.text', { from: props.from, to: props.to, timeZone })}
          {props.sample && (
            <>
              {' · '}
              <span data-testid="u8-period-sample">{t('u8.period.sample')}</span>
            </>
          )}
        </Box>
      )}
    </SpaceBetween>
  );
}
