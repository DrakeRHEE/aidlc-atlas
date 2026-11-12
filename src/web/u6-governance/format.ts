// Display helpers of the U6 screens (BR47.1, BR48.2, BR49.1, BR51.1, NFR6.56): the state icon
// and its words ('● 켜짐 (Claude Code)'), reason sentences, version words and the header line.
// The icon is decoration (aria-hidden on screen); the words are what is read. Pure functions.
import {
  ALL_UNKNOWN_REASONS,
  HARNESS_LABELS,
  isKnownHarness,
  PLUGIN_STATES,
  REASON_CODES,
  STATE_CODES,
  type AidlcAdoption,
  type IntentVersionEstimate,
  type PluginCellLine,
  type PluginState,
  type UnknownReason,
  type UnknownReasonCounts,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';
import type { AdoptionBadgeState } from '../app-shell/visual/index.ts';

export const STATE_ICONS: Readonly<Record<PluginState, string>> = {
  enabled: '●',
  'installed-disabled': '◐',
  'not-applied': '○',
  unknown: '?',
  'not-offered': '—',
  // U16 (BR128.1): the same half-filled symbol as installed-disabled; the words differ
  // ('합성됨·꺼짐'), and the words are what is read.
  'composed-disabled': '◐',
};

const stateByCode = new Map(PLUGIN_STATES.map((s) => [STATE_CODES[s], s]));
// U16: every reason, the aidlc-only record-unreadable included (UNKNOWN_REASONS stays at the
// four keys of the queryless answer).
const reasonByCode = new Map(ALL_UNKNOWN_REASONS.map((r) => [REASON_CODES[r], r]));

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

// U16 (BR126.4, BR128.1; interaction-spec PluginStatusCell): the lines of one AI-DLC adoption
// cell. Each line is a symbol + words pair the AdoptionBadge draws; the symbol never carries
// the meaning alone.

/** One line of an aidlc cell; `state` null means plain words without a symbol. */
export interface AdoptionLineText {
  readonly state: AdoptionBadgeState | null;
  readonly text: string;
}

/** The state line of a cell always has a symbol. */
export interface AdoptionStateText extends AdoptionLineText {
  readonly state: AdoptionBadgeState;
}

/** The state line: '켜짐 0.1.0', '켜짐(선택 없음=전부) 0.2.0', '미합성', '확인 불가 — <이유>'. */
export function adoptionStateText(
  t: Translate,
  line: PluginCellLine,
  reasonFile: string | null = null,
): AdoptionStateText {
  const state = stateOfCode(line.s);
  if (state === 'unknown') {
    const reason = reasonOfCode(line.r);
    return {
      state: 'unknown',
      text: t('u6.adoption.unknown', {
        reason: reason !== null ? reasonText(t, reason, reasonFile ?? line.f ?? null) : '',
      }),
    };
  }
  if (state === 'not-applied') return { state: 'not-applied', text: t('u6.adoption.notApplied') };
  const version = line.v ?? '';
  if (state === 'composed-disabled') {
    return { state: 'composed-disabled', text: t('u6.adoption.disabled', { version }) };
  }
  // Enabled. Which record switched it on (a missing `plugins` key or the list) is the cell
  // detail's evidence line: the C33 short line carries no evidence field.
  return { state: 'enabled', text: t('u6.adoption.enabled', { version }) };
}

/** The version line: '버전 다름(저작 x.y.z)' or '저작 버전 모름'; null when there is none. */
export function adoptionVersionText(t: Translate, line: PluginCellLine): AdoptionStateText | null {
  if (line.m === 'diff') {
    return {
      state: 'version-diff',
      text: t('u6.adoption.versionDiff', { authored: line.a ?? '' }),
    };
  }
  if (line.m === 'unknown') {
    return { state: 'version-unknown', text: t('u6.adoption.versionUnknown') };
  }
  return null;
}

/** The type add-on lines: the added stages, and/or "the effect is not in the records". */
export function adoptionTypeTexts(t: Translate, line: PluginCellLine): AdoptionLineText[] {
  const state = stateOfCode(line.s);
  if (state === 'unknown') return [];
  const out: AdoptionLineText[] = [];
  const stages = (line.g ?? []).map((value) => {
    const [slug, phase] = value.split('|');
    return phase ? t('u6.adoption.stage', { slug: slug ?? '', phase }) : (slug ?? '');
  });
  // The added-stage line carries no symbol (interaction-spec PluginStatusCell).
  if (stages.length > 0) {
    out.push({ state: null, text: t('u6.adoption.stages', { list: stages.join(', ') }) });
  }
  if (line.t === 'o') {
    out.push({ state: 'effect-unknown', text: t('u6.adoption.overlayEffect') });
  } else if (line.t === 'b') {
    out.push({ state: 'effect-unknown', text: t('u6.adoption.overlayEffect') });
  } else if (line.t === 'x' || line.t === '?') {
    out.push({ state: 'effect-unknown', text: t('u6.adoption.effectUnknown') });
  }
  return out;
}

/**
 * FR9: '적용 2개 · prd-doc 0.1.0 버전 다름(저작 0.2.0), …' + '꺼짐 1개' / '확인 불가'. U37
 * (BR375.3): the plain-text summary carries no warning sign (an emoji); the words say it.
 */
export function adoptionSummaryText(t: Translate, adoption: AidlcAdoption | undefined): string {
  if (!adoption) return '';
  if (adoption.unknown) return t('u6.adoption.slotUnknown');
  const parts: string[] = [];
  if (adoption.enabled.length > 0) {
    const list = adoption.enabled
      .map((plugin) => {
        // A plugin whose authored version is not unique shows its name and version only (m7).
        const diff =
          plugin.versionMark === 'diff'
            ? ` ${t('u6.adoption.versionDiff', { authored: plugin.authoredVersion ?? '' })}`
            : '';
        return `${plugin.name} ${plugin.version}${diff}`;
      })
      .join(', ');
    parts.push(t('u6.adoption.slotEnabled', { count: adoption.enabled.length, list }));
  }
  if (adoption.disabledCount > 0) {
    parts.push(t('u6.adoption.slotDisabled', { count: adoption.disabledCount }));
  }
  return parts.length > 0 ? parts.join(' · ') : t('u6.adoption.slotNone');
}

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
  byReason: UnknownReasonCounts | undefined,
): string | null {
  if (!byReason) return null;
  // U16: the aidlc answer may also count record-unreadable, so every reason is summed.
  const parts = ALL_UNKNOWN_REASONS.filter((r) => (byReason[r] ?? 0) > 0);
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
