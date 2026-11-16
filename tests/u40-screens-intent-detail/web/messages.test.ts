// U40 wordings (NFR4.401, NFR2.401): every new key has a Korean and an English text, the shared
// retry key replaced the graph's own, the placeholders are numbers only, and the keys the screens
// no longer use are gone from both languages.
import { describe, expect, it } from 'vitest';
import type { MessageBundle } from '../../../src/web/app-shell/registry.ts';
import { U10_MESSAGES } from '../../../src/web/u10-value-insights/messages.ts';
import { U4_MESSAGES } from '../../../src/web/u4-decisions-time/messages.ts';
import { U9_MESSAGES } from '../../../src/web/u9-traceability/messages.ts';

const BUNDLES: ReadonlyArray<readonly [string, { ko: MessageBundle; en: MessageBundle }]> = [
  ['u4', U4_MESSAGES],
  ['u9', U9_MESSAGES],
  ['u10', U10_MESSAGES],
];
const textOf = (key: string, lang: 'ko' | 'en'): string | undefined =>
  BUNDLES.find(([prefix]) => key.startsWith(`${prefix}.`))?.[1][lang][key];

const NEW_KEYS: Readonly<Record<string, readonly [ko: string, en: string]>> = {
  'u4.summary.wait': ['대기', 'Waiting'],
  'u4.summary.participantsLine': ['참여자 {count}명', '{count} participants'],
  'u4.summary.participantsLineUnresolved': [
    '참여자 {count}명 (미확인 {unresolved})',
    '{count} participants ({unresolved} unresolved)',
  ],
  'u4.retry': ['다시 시도', 'Retry'],
  'u9.summary.topUnit': ['상위 FR', 'Top FRs'],
  'u9.summary.rest': [
    '하위 FR {sub} · NFR Met {nfr} · 끊김 {broken}',
    'Sub FRs {sub} · NFR Met {nfr} · Broken {broken}',
  ],
  'u9.summary.restNotYet': [
    '하위 FR {sub} · NFR Met {nfr} · 아직 추적 전',
    'Sub FRs {sub} · NFR Met {nfr} · not yet traced',
  ],
  'u10.value.leverage.label': ['지렛대', 'Leverage'],
  'u10.value.leverage.hours': ['사람 {human} → {total} 분량', 'Human {human} → {total}'],
  'u10.value.leverage.none': ['정보 없음', 'No data'],
};

const GONE = [
  'u4.graph.retry',
  'u4.gantt.tableHide',
  'u4.gantt.legend.work',
  'u4.graph.view.graph',
  'u4.graph.view.table',
  'u4.graph.viewLabel',
  'u4.summary.cost',
  'u4.summary.participants',
  'u4.summary.participantsValue',
  'u4.summary.participantsUnresolved',
  'u9.summary.text',
  'u9.summary.textNotYet',
  'u9.summary.link',
];

describe('U40 wordings (NFR4.401)', () => {
  it('has every new key in Korean and English with the agreed texts', () => {
    for (const [key, [ko, en]] of Object.entries(NEW_KEYS)) {
      expect([key, textOf(key, 'ko'), textOf(key, 'en')]).toEqual([key, ko, en]);
    }
  });

  it('fills the new wordings with number values only (NFR2.401)', () => {
    const NUMBER_NAMES = new Set(['count', 'unresolved', 'sub', 'nfr', 'broken', 'human', 'total']);
    for (const [ko, en] of Object.values(NEW_KEYS)) {
      const names = [...`${ko} ${en}`.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);
      expect(names.filter((name) => !NUMBER_NAMES.has(name))).toEqual([]);
    }
  });

  it('drops the keys the screens no longer use from both languages', () => {
    for (const key of GONE) {
      expect([key, textOf(key, 'ko'), textOf(key, 'en')]).toEqual([key, undefined, undefined]);
    }
  });
});
