// Display helpers of the U4 screens: hour texts through the shared time rules with the screen
// language's words (BR28.5), local date-times (NFR8.4), lane names with their evidence, and
// recorded text with its two-character '\n' shown as line breaks (BR26.5, NFR2.25).
import { createElement, Fragment, type ReactNode } from 'react';
import type { DecisionEvent } from '../../shared/contracts/index.ts';
import { elapsedLabel, formatHours } from '../../shared/time-rules/index.ts';
import type { Translate } from '../app-shell/messages.ts';
import { formatDateTime } from '../app-shell/visual/index.ts';

export function hoursText(t: Translate, hours: number): string {
  return formatHours(hours, { lessThanTenth: t('u4.hours.lessThanTenth') });
}

/**
 * U40 (BR402.6): an hour value as a KPI cell's number and unit - "4.1" and "h". A value with no
 * plain number ("0.1h 미만") stays whole as the number, without a unit.
 */
export function hoursParts(t: Translate, hours: number): { value: string; unit?: string } {
  const text = hoursText(t, hours);
  return /^\d+(\.\d+)?h$/.test(text) ? { value: text.slice(0, -1), unit: 'h' } : { value: text };
}

export function elapsedText(t: Translate, elapsedHours: number, waitHours: number): string {
  return elapsedLabel(
    elapsedHours,
    waitHours,
    (elapsed, wait) => t('u4.hours.elapsed', { elapsed, wait }),
    { lessThanTenth: t('u4.hours.lessThanTenth') },
  );
}

/** U11 (BR85.2, NFR8.11): the app language of the catalog (VisualKit formatDateTime). */
export const visualLang = (t: Translate): 'ko' | 'en' => (t('u4.lang') === 'en' ? 'en' : 'ko');

/** U11 (BR85.2): this browser's time zone, the zone localDateTime shows times in. */
export const browserTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * A UTC instant in this computer's time zone. U14 (BR101.2, NFR8.51): in the app language
 * through the C25 formatDateTime (it followed the browser's own locale before).
 */
export function localDateTime(iso: string, lang: 'ko' | 'en'): string {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? iso : formatDateTime(ms, lang, browserTimeZone());
}

/** Lane / person name as shown: '미확인' for unresolved deciders, reviewer names for AI. */
export function personName(
  t: Translate,
  e: Pick<DecisionEvent, 'personBasis' | 'displayName' | 'actorKind'>,
): string {
  if (e.actorKind === 'agent') return t('u4.agent');
  if (e.personBasis === 'unresolved') return t('u4.unresolved');
  return e.displayName;
}

/** Name with its evidence (U3 BR18.5), e.g. 'Kim Minji (매핑표)'. */
export function personWithBasis(
  t: Translate,
  e: Pick<DecisionEvent, 'personBasis' | 'displayName' | 'actorKind' | 'isBot'>,
): string {
  const name = personName(t, e);
  if (e.actorKind !== 'human' || e.personBasis === null) return name;
  if (e.personBasis === 'unresolved') return e.isBot ? `${name} (${t('u4.bot')})` : name;
  return `${name} (${t(`u4.basis.${e.personBasis}`)})`;
}

export function decisionName(t: Translate, e: Pick<DecisionEvent, 'letter' | 'subkind'>): string {
  if (e.letter === null) return '';
  if (e.letter === 'A' && e.subkind === 'autonomous') return t('u4.letter.autonomous');
  return t(`u4.letter.${e.letter}`);
}

export function stageText(t: Translate, stage: string, unit: string | null): string {
  const name = stage === '' ? t('u4.noStage') : stage;
  return unit ? `${name} (${unit})` : name;
}

/** Pagination labels whose page names hold the visible number (WCAG 2.5.3 label in name). */
export function paginationLabels(t: Translate) {
  return {
    pageLabel: (n: number) => t('u4.page.label', { n }),
    nextPageLabel: t('u4.page.next'),
    previousPageLabel: t('u4.page.previous'),
  };
}

/** Recorded text as React text nodes; the two characters '\n' become <br/> (never HTML). */
export function MultilineText({ text }: { text: string }): ReactNode {
  const pieces = text.split('\\n');
  return createElement(
    Fragment,
    null,
    ...pieces.flatMap((piece, i) =>
      i === 0 ? [piece] : [createElement('br', { key: `br-${i}` }), piece],
    ),
  );
}
