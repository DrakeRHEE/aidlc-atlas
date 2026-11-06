// U14 intent list model (BR100.2, BR101.1, NFR6.51, performance-design.md section 2): pure
// functions of the intent list and the intent detail header - how many filters are set, which
// keys to ask C29 for, the progress text of the "current stage" cell and the key-set compare
// that drops a late progress answer. Pure (tested in the node project; ESLint keeps React and
// Cloudscape out).
import { MAX_PROGRESS_KEYS, toStatusGroup } from '../../shared/contracts/index.ts';

export type ListLang = 'ko' | 'en';

/** The C29 numbers a cell needs (IntentProgress without its key). */
export interface ProgressNumbers {
  readonly completed: boolean;
  readonly doneStages: number;
  readonly totalStages: number;
}

/**
 * BR100.2: the number of filters set in the address query. The start-date range is one filter
 * (from and to together), so the seven filter fields count at most seven.
 */
export function activeFilterCount(filters: Readonly<Record<string, string | undefined>>): number {
  let count = 0;
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === '' || key === 'to') continue;
    count += 1;
  }
  const hasTo = filters.to !== undefined && filters.to !== '';
  const hasFrom = filters.from !== undefined && filters.from !== '';
  return hasTo && !hasFrom ? count + 1 : count;
}

/**
 * BR101.1: the keys of the shown rows whose status is complete, in row order, without
 * duplicates; a key holding a comma is left out (the C29 keys are comma-separated, like the
 * U5 batch route). At most 50. Empty means no request.
 */
export function progressKeys(
  rows: readonly { readonly intentKey: string; readonly status: string }[],
): string[] {
  const keys: string[] = [];
  for (const row of rows) {
    if (keys.length === MAX_PROGRESS_KEYS) break;
    if (toStatusGroup(row.status) !== 'complete' || row.intentKey.includes(',')) continue;
    if (!keys.includes(row.intentKey)) keys.push(row.intentKey);
  }
  return keys;
}

const TEXTS: Readonly<Record<ListLang, { done: string; counted: string }>> = {
  ko: { done: '✓ 완료', counted: '✓ 완료 · 끝난 단계 {done} / {total}' },
  en: { done: '✓ Complete', counted: '✓ Complete · stages done {done} / {total}' },
};

/**
 * BR101.1: the text of a complete intent - "✓ 완료 · 끝난 단계 n / m" when C29 answered with
 * completed true and stages to count, "✓ 완료" otherwise (no answer, failed, 0 stages, or C29
 * saying it is no longer complete: the numbers are drawn only when C29 says complete).
 */
export function progressText(progress: ProgressNumbers | null | undefined, lang: ListLang): string {
  const texts = TEXTS[lang];
  if (!progress || !progress.completed || progress.totalStages === 0) return texts.done;
  return texts.counted
    .replace('{done}', String(progress.doneStages))
    .replace('{total}', String(progress.totalStages));
}

/**
 * The "current stage" cell: a complete row shows progressText; any other row its current
 * stage name, or the dash when it has none (the earlier value, unchanged).
 */
export function stageCellText(
  row: { readonly status: string; readonly currentStage: string | null },
  progress: ProgressNumbers | null | undefined,
  lang: ListLang,
  dash: string,
): string {
  if (toStatusGroup(row.status) === 'complete') return progressText(progress, lang);
  return row.currentStage ?? dash;
}

/** NFR6.51: true when two key lists hold the same keys (order and repeats do not matter). */
export function sameKeySet(a: readonly string[], b: readonly string[]): boolean {
  const left = new Set(a);
  const right = new Set(b);
  if (left.size !== right.size) return false;
  for (const key of left) if (!right.has(key)) return false;
  return true;
}
