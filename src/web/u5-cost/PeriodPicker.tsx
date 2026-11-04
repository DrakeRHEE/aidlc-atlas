// Period choice of the cost screen (BR41.1, W24 step 2): all (first), this month, last month,
// this year, or custom dates. The preset dates are made in the server's time zone
// (meta.timeZone) at the current instant; the chosen period text is always shown.
import DateRangePicker, {
  type DateRangePickerProps,
} from '@cloudscape-design/components/date-range-picker';
import FormField from '@cloudscape-design/components/form-field';
import SegmentedControl from '@cloudscape-design/components/segmented-control';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Box from '@cloudscape-design/components/box';
import type { CostPeriod } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { periodText, type PeriodChoice } from './format.ts';

const CHOICES: readonly PeriodChoice[] = ['all', 'thisMonth', 'lastMonth', 'thisYear', 'custom'];

export interface PeriodPickerProps {
  readonly choice: PeriodChoice;
  /** The dates the summary uses (preset dates or the custom ones). */
  readonly period: CostPeriod;
  readonly timeZone: string;
  onChoice(choice: PeriodChoice): void;
  onCustom(period: CostPeriod): void;
}

export function PeriodPicker(props: PeriodPickerProps) {
  const t = useT();
  const custom = props.choice === 'custom';
  const range: DateRangePickerProps.Value | null =
    custom && (props.period.from || props.period.to)
      ? { type: 'absolute', startDate: props.period.from ?? '', endDate: props.period.to ?? '' }
      : null;
  return (
    <SpaceBetween size="xs">
      <FormField label={t('u5.period.label')}>
        <div data-testid="u5-period">
          <SegmentedControl
            selectedId={props.choice}
            label={t('u5.period.label')}
            options={CHOICES.map((id) => ({ id, text: t(`u5.period.${id}`) }))}
            onChange={({ detail }) => props.onChoice(detail.selectedId as PeriodChoice)}
          />
        </div>
      </FormField>
      {custom && (
        <div data-testid="u5-range-picker">
          <DateRangePicker
            value={range}
            dateOnly
            rangeSelectorMode="absolute-only"
            relativeOptions={[]}
            placeholder={t('u5.period.placeholder')}
            isValidRange={(value) =>
              value?.type === 'absolute' && value.startDate > value.endDate
                ? { valid: false, errorMessage: t('u5.period.error') }
                : { valid: true }
            }
            onChange={({ detail }) => {
              const v = detail.value;
              props.onCustom(
                v?.type === 'absolute'
                  ? { from: v.startDate.slice(0, 10) || null, to: v.endDate.slice(0, 10) || null }
                  : { from: null, to: null },
              );
            }}
          />
        </div>
      )}
      <Box variant="small" data-testid="u5-period-text">
        {t('u5.period.text', { text: periodText(t, props.period) })} ·{' '}
        {t('u5.period.timeZone', { timeZone: props.timeZone })}
      </Box>
    </SpaceBetween>
  );
}
