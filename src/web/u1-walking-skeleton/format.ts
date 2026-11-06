// Display helpers. Times arrive as UTC ISO strings and are shown in this computer's time
// zone (NFR8.1, BR5.2). U14 (BR101.2, NFR8.51): in the app language through the shared C25
// formatDateTime - no fixed ko-KR format any more.
import type { Translate } from '../app-shell/messages.ts';
import { formatDateTime as formatInstant } from '../app-shell/visual/index.ts';

/** The app language of the message catalog (no shell state needed). */
export const catalogLang = (t: Translate): 'ko' | 'en' => (t('u1.lang') === 'en' ? 'en' : 'ko');

const browserTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** An instant in the app language and this browser's time zone; `fallback` for none. */
export function formatDateTime(iso: string | null, fallback: string, lang: 'ko' | 'en'): string {
  if (iso === null) return fallback;
  return formatInstant(iso, lang, browserTimeZone()) || fallback;
}

const collator = new Intl.Collator('ko', { sensitivity: 'base', numeric: true });

/** BR5.1: names compared case-insensitively with the screen language's rules. */
export function byName<T>(name: (item: T) => string) {
  return (a: T, b: T): number => collator.compare(name(a), name(b));
}
