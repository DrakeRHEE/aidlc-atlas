// U39 sample notice flag (BR392.3, SC-2, NFR2.392, NFR6.391): unset reads false, a write reads
// true, only the key atlas.sampleNotice.dismissed with the value '1' is written, any other value
// reads false, a throwing read or write answers false instead of throwing, and without a browser
// storage (no window here) both answer false. Injected fake storages only - no real
// localStorage.
import { describe, expect, it } from 'vitest';
import {
  readSampleNoticeDismissed,
  SAMPLE_NOTICE_DISMISS_KEY,
  SAMPLE_NOTICE_DISMISS_VALUE,
  writeSampleNoticeDismissed,
  type SampleNoticeStorage,
} from '../../../src/web/u7-demo/sample-notice-storage.ts';

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  const writes: Array<[string, string]> = [];
  const storage: SampleNoticeStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      writes.push([key, value]);
      values.set(key, value);
    },
  };
  return { storage: () => storage, writes };
}

const throwing: SampleNoticeStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('quota');
  },
};

describe('U39 sample notice flag (BR392.3)', () => {
  it('reads false before anything was written', () => {
    expect(readSampleNoticeDismissed(memoryStorage().storage)).toBe(false);
  });

  it('writes the one key and value, then reads true', () => {
    const memory = memoryStorage();
    expect(writeSampleNoticeDismissed(memory.storage)).toBe(true);
    expect(memory.writes).toEqual([['atlas.sampleNotice.dismissed', '1']]);
    expect([SAMPLE_NOTICE_DISMISS_KEY, SAMPLE_NOTICE_DISMISS_VALUE]).toEqual([
      'atlas.sampleNotice.dismissed',
      '1',
    ]);
    expect(readSampleNoticeDismissed(memory.storage)).toBe(true);
  });

  it('reads false for any other stored value', () => {
    for (const value of ['0', 'true', '', '11']) {
      const memory = memoryStorage({ [SAMPLE_NOTICE_DISMISS_KEY]: value });
      expect(readSampleNoticeDismissed(memory.storage)).toBe(false);
    }
  });

  it('answers false when reading throws (the notice shows)', () => {
    expect(readSampleNoticeDismissed(() => throwing)).toBe(false);
  });

  it('answers false when writing throws (the caller keeps it closed in memory)', () => {
    expect(writeSampleNoticeDismissed(() => throwing)).toBe(false);
  });

  it('answers false without a browser storage (no window in this project)', () => {
    expect(typeof window).toBe('undefined');
    expect(readSampleNoticeDismissed()).toBe(false);
    expect(writeSampleNoticeDismissed()).toBe(false);
  });
});
