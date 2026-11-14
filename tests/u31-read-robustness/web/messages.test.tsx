// U31 wordings (NFR4.311, frontend-components.md section 5): every new wording is there in
// Korean and English under its unit's prefix - the shell's failed-line time, the U2 reading
// notice, the reading status and the lazy place texts, the lazy read-settings wordings and the
// stale anomaly mark - and none is empty.
import { describe, expect, it } from 'vitest';
import { SHELL_MESSAGES } from '../../../src/web/app-shell/messages.ts';
import { U2_MESSAGES } from '../../../src/web/u2-ingestion/messages.ts';
import { READ_MESSAGES } from '../../../src/web/u2-ingestion/read-settings/messages.ts';
import { PART_MESSAGES } from '../../../src/web/u11-briefing/part-messages.ts';

const filled = (bundle: Readonly<Record<string, string | undefined>>, keys: readonly string[]) =>
  keys.every((k) => typeof bundle[k] === 'string' && bundle[k]!.trim() !== '');

describe('U31 wordings in ko and en (NFR4.311)', () => {
  it('adds the shell, U2 and anomaly wordings in both languages under their prefixes', () => {
    const shell = ['u1.shell.partial.lastGood'];
    const u2 = [
      'u2.notice.reading',
      'u2.settings.status.reading',
      'u2.lazy.loading',
      'u2.lazy.failed',
      'u2.lazy.retry',
    ];
    const part = ['u11.anomalies.stale', 'u11.anomalies.stale.asOf'];
    for (const lang of ['ko', 'en'] as const) {
      expect(filled(SHELL_MESSAGES[lang], shell), lang).toBe(true);
      expect(filled(U2_MESSAGES[lang], u2), lang).toBe(true);
      expect(filled(PART_MESSAGES[lang], part), lang).toBe(true);
    }
    expect(SHELL_MESSAGES.ko['u1.shell.partial.lastGood']).toBe('마지막 정상 데이터 {time} 기준');
    expect(PART_MESSAGES.en['u11.anomalies.stale']).toBe('Stale');
  });

  it('keeps the lazy read-settings wordings paired, prefixed u2.read. and filled', () => {
    const keys = Object.keys(READ_MESSAGES.ko);
    expect(keys.length).toBe(10);
    expect(Object.keys(READ_MESSAGES.en)).toEqual(keys);
    expect(keys.every((k) => k.startsWith('u2.read.'))).toBe(true);
    expect(filled(READ_MESSAGES.ko, keys) && filled(READ_MESSAGES.en, keys)).toBe(true);
    expect(READ_MESSAGES.ko['u2.read.cache.clear']).toBe('읽기 캐시 지우기');
    expect(READ_MESSAGES.en['u2.read.large.read']).toBe('Read this file');
  });
});
