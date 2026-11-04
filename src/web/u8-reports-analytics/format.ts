// Display helpers shared by the report screen and the text exports (BR63.2: the files use the
// screen's number shapes). Pure functions: hours with one decimal, '$12.34', the localized
// unassigned organization name and the header values of a period summary.
import { UNASSIGNED_ORG_KEY, type PeriodSummary } from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';

/** One decimal, half away from zero (BR28.5 shape), as text. */
export const oneDecimal = (value: number): string => (Math.round(value * 10) / 10).toFixed(1);

/** '12.3시간' / '12.3 h'. */
export const hoursText = (t: Translate, hours: number): string =>
  t('u8.unit.hours', { value: oneDecimal(hours) });

/** '$12.34 (추정)' or the no-information words. */
export const costText = (t: Translate, usd: string | null): string =>
  usd === null ? t('u8.cost.none') : t('u8.cost.estimate', { usd });

/** The unassigned group in the screen language; other names as recorded (NFR7.19). */
export const orgText = (t: Translate, orgKey: string, orgName: string): string =>
  orgKey === UNASSIGNED_ORG_KEY ? t('u8.org.unassigned') : orgName;

/** The data mode words (BR58.1: sample, not demo). */
export const dataModeText = (t: Translate, mode: PeriodSummary['dataMode']): string =>
  t(mode === 'demo' ? 'u8.dataMode.demo' : 'u8.dataMode.real');

/** 'YYYY-MM-DD HH:MM' of an ISO instant in a time zone. */
export function dateTimeText(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(Date.parse(iso));
  const get = (type: string): string => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}
