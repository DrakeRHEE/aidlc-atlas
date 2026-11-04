// Display helpers of the U6 screens (BR47.1, BR48.2, BR49.1, BR51.1, NFR6.56): the state icon
// and its words ('● 켜짐 (Claude Code)'), reason sentences, version words and the header line.
// The icon is decoration (aria-hidden on screen); the words are what is read. Pure functions.
import {
  HARNESS_LABELS,
  isKnownHarness,
  PLUGIN_STATES,
  REASON_CODES,
  STATE_CODES,
  UNKNOWN_REASONS,
  type IntentVersionEstimate,
  type PluginState,
  type UnknownReason,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';

export const STATE_ICONS: Readonly<Record<PluginState, string>> = {
  enabled: '●',
  'installed-disabled': '◐',
  'not-applied': '○',
  unknown: '?',
  'not-offered': '—',
};

const stateByCode = new Map(PLUGIN_STATES.map((s) => [STATE_CODES[s], s]));
const reasonByCode = new Map(UNKNOWN_REASONS.map((r) => [REASON_CODES[r], r]));

/** The state of a short cell line code ('e' -> enabled); unknown codes read as unknown. */
export const stateOfCode = (code: string): PluginState => stateByCode.get(code) ?? 'unknown';
export const reasonOfCode = (code: string | undefined): UnknownReason | null =>
  code === undefined ? null : (reasonByCode.get(code) ?? null);

/** 'Claude Code', 'Kiro', … ; 'unknown' -> '하니스 모름'; anything else as written. */
export function harnessLabel(t: Translate, harness: string): string {
  if (isKnownHarness(harness)) return HARNESS_LABELS[harness];
  if (harness === 'unknown') return t('u6.harness.unknown');
  return harness;
}

/** The words of a line without the icon: '켜짐 (Claude Code)'. */
export const stateText = (t: Translate, state: PluginState, harness: string): string =>
  `${t(`u6.state.${state}`)} (${harnessLabel(t, harness)})`;

/** The full line: '● 켜짐 (Claude Code)'. */
export const lineText = (t: Translate, state: PluginState, harness: string): string =>
  `${STATE_ICONS[state]} ${stateText(t, state, harness)}`;

/** BR46.2 reason sentence; the settings file is named. */
export const reasonText = (t: Translate, reason: UnknownReason, file: string | null): string =>
  t(`u6.unknownReason.${reason}`, { file: file ?? '' });

/** A version or '버전 정보 없음' / '버전 표식을 읽을 수 없습니다'. */
export function versionText(t: Translate, version: string | null, unreadable = false): string {
  if (version !== null) return version;
  return unreadable ? t('u6.version.unreadable') : t('u6.version.none');
}

/** C19-4: '버전 2.11.2 (추정)', '2.10.4 → 2.11.2 (추정)', or '버전 정보 없음'. */
export function intentVersionText(t: Translate, estimate: IntentVersionEstimate): string {
  const { versionAtStart: from, versionAtEnd: to } = estimate;
  if (from === null && to === null) return t('u6.version.none');
  if (from === null || to === null || from === to) {
    return t('u6.version.intent', { version: (from ?? to)! });
  }
  return t('u6.version.intentRange', { from, to });
}

/** NFR6.56 header line, or null when nothing is unknown. */
export function unknownSummary(
  t: Translate,
  byReason: Readonly<Record<UnknownReason, number>> | undefined,
): string | null {
  if (!byReason) return null;
  const parts = UNKNOWN_REASONS.filter((r) => (byReason[r] ?? 0) > 0);
  const total = parts.reduce((n, r) => n + (byReason[r] ?? 0), 0);
  if (total === 0) return null;
  return t('u6.status.unknownSummary', {
    count: total,
    list: parts
      .map((r) => t(`u6.status.unknownPart.${r}`, { count: byReason[r] ?? 0 }))
      .join(' · '),
  });
}

/** A date-time in this computer's time zone (NFR8.6). */
export function localTime(iso: string | null, lang: string): string | null {
  if (iso === null) return null;
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return null;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ko-KR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(time);
}
