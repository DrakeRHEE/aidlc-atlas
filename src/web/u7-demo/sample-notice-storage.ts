// U39 sample notice flag (BR392.3, SC-2, NFR2.392, NFR6.391; the U3 onboarding.ts shape): the one
// browser flag "the sample notice was closed" - a constant key and value in localStorage, nothing
// else stored. Reading or writing never throws: a storage that cannot be read counts as "not
// closed" (the notice shows, the safe side), and a failed write answers false so the caller keeps
// the notice closed in memory for this app run (GuideProvider).

export const SAMPLE_NOTICE_DISMISS_KEY = 'atlas.sampleNotice.dismissed';
export const SAMPLE_NOTICE_DISMISS_VALUE = '1';

/** The storage the flag lives in (tests pass their own). */
export type SampleNoticeStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): SampleNoticeStorage {
  return window.localStorage;
}

/** True when this browser closed the notice; false when the storage cannot be read. */
export function readSampleNoticeDismissed(
  storage: () => SampleNoticeStorage = browserStorage,
): boolean {
  try {
    return storage().getItem(SAMPLE_NOTICE_DISMISS_KEY) === SAMPLE_NOTICE_DISMISS_VALUE;
  } catch {
    return false;
  }
}

/** Writes the flag; false when the storage cannot be written. */
export function writeSampleNoticeDismissed(
  storage: () => SampleNoticeStorage = browserStorage,
): boolean {
  try {
    storage().setItem(SAMPLE_NOTICE_DISMISS_KEY, SAMPLE_NOTICE_DISMISS_VALUE);
    return true;
  } catch {
    return false;
  }
}
