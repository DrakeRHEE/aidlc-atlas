// U14 texts (NFR8.51): every message key U14 added exists in Korean and English with the same
// placeholders, and the shown date-time texts no longer use a fixed ko-KR (or browser-locale)
// format - they go through the shared C25 formatDateTime with the app language.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { U1_MESSAGES } from '../../../src/web/u1-walking-skeleton/messages.ts';
import { U2_MESSAGES } from '../../../src/web/u2-ingestion/messages.ts';
import { U3_MESSAGES } from '../../../src/web/u3-hierarchy-people/messages.ts';
import { U4_MESSAGES } from '../../../src/web/u4-decisions-time/messages.ts';

const U14_KEYS: ReadonlyArray<
  readonly [Readonly<Record<'ko' | 'en', Record<string, string>>>, string[]]
> = [
  [U1_MESSAGES, ['u1.lang']],
  [U2_MESSAGES, ['u2.top.settings', 'u2.top.theme.group', 'u2.top.records', 'u2.top.reloading']],
  [
    U3_MESSAGES,
    ['u3.title.project', 'u3.title.space', 'u3.filter.section', 'u3.filter.sectionApplied'],
  ],
  [U4_MESSAGES, ['u4.title.intent', 'u4.kind.dispositionCount']],
];

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
const source = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

describe('U14 texts (NFR8.51)', () => {
  it('has every new key in Korean and English with the same placeholders', () => {
    for (const [bundle, keys] of U14_KEYS) {
      for (const key of keys) {
        expect(bundle.ko[key], `ko ${key}`).toBeTruthy();
        expect(bundle.en[key], `en ${key}`).toBeTruthy();
        expect(placeholders(bundle.en[key]!), key).toEqual(placeholders(bundle.ko[key]!));
      }
    }
  });

  it('formats the shown date-times without a fixed ko-KR or browser-locale format', () => {
    for (const path of [
      'src/web/u1-walking-skeleton/format.ts',
      'src/web/u4-decisions-time/format.ts',
      'src/web/app-shell/visual/RelativeTime.tsx',
      'src/web/u3-hierarchy-people/IntentTable.tsx',
    ]) {
      const text = source(path);
      expect(text, path).not.toMatch(/['"]ko-KR['"]/);
      expect(text, path).not.toMatch(/DateTimeFormat\(\s*undefined/);
    }
  });
});
