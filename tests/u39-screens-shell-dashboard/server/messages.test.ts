// U39 wording (NFR2.391, NFR4.391, SC-1; frontend-components.md section 5): the seven agreed
// wordings (six new keys; the data item reuses the switch's key, review trim A) exist in Korean
// and English under their unit's prefix with the agreed texts, the only
// placeholder is {count}, and demo scene 1 names the organization list in both languages.
import { describe, expect, it } from 'vitest';
import { SHELL_MESSAGES } from '../../../src/web/app-shell/messages.ts';
import { U2_MESSAGES } from '../../../src/web/u2-ingestion/messages.ts';
import { U7_MESSAGES } from '../../../src/web/u7-demo/messages.ts';

const NEW_PAIRS: ReadonlyArray<[bundle: 'u1' | 'u2' | 'u7', key: string, ko: string, en: string]> =
  [
    ['u1', 'u1.shell.dataModeShort.demo', '샘플', 'Sample'],
    ['u1', 'u1.shell.dataModeShort.real', '실제', 'Real'],
    ['u2', 'u2.top.dataGroup', '데이터', 'Data'],
    // Review trim A: the narrow menu's data item reuses the switch's key (same text).
    ['u2', 'u2.top.mode.switch', '실제 데이터', 'Real data'],
    [
      'u2',
      'u2.top.settingsWithUnreadable',
      '설정 {count}, 읽지 못한 기록 {count}개',
      'Settings {count}, {count} unreadable records',
    ],
    ['u7', 'u7.notice.open', '샘플 안내 보기', 'Show the sample notice'],
    [
      'u7',
      'u7.notice.reopenHint',
      '상단 표시줄의 정보 아이콘으로 다시 볼 수 있습니다.',
      'You can open it again from the info icon in the top bar.',
    ],
  ];

const BUNDLES = { u1: SHELL_MESSAGES, u2: U2_MESSAGES, u7: U7_MESSAGES } as const;

describe('U39 wording (NFR4.391)', () => {
  it('has the seven agreed wordings in Korean and English (six new keys, one reused)', () => {
    for (const [unit, key, ko, en] of NEW_PAIRS) {
      expect(key.startsWith(`${unit}.`), key).toBe(true);
      expect(BUNDLES[unit].ko[key], key).toBe(ko);
      expect(BUNDLES[unit].en[key], key).toBe(en);
    }
    expect(NEW_PAIRS).toHaveLength(7);
    // Review trim A: no second key for the same "실제 데이터" text.
    expect(Object.keys(U2_MESSAGES.ko).filter((k) => k === 'u2.top.realDataItem')).toEqual([]);
  });

  it('uses {count} as the only placeholder (SC-1)', () => {
    const placeholders = NEW_PAIRS.flatMap(([, , ko, en]) => [
      ...`${ko}${en}`.matchAll(/\{(\w+)\}/g),
    ]).map((m) => m[1]);
    expect(new Set(placeholders)).toEqual(new Set(['count']));
    expect(NEW_PAIRS.every(([, , ko, en]) => !/[<>]/.test(`${ko}${en}`))).toBe(true);
  });

  it('starts the [설정] name with the drawn word and number (review Minor 2)', () => {
    expect(U2_MESSAGES.ko['u2.top.settingsWithUnreadable']!.startsWith('설정 {count},')).toBe(true);
    expect(U2_MESSAGES.en['u2.top.settingsWithUnreadable']!.startsWith('Settings {count},')).toBe(
      true,
    );
  });

  it('adds the cards wording of the table toggle in both languages (review Minor 3)', () => {
    expect(SHELL_MESSAGES.ko['u10.visual.tableView.showCards']).toBe('카드로 보기');
    expect(SHELL_MESSAGES.en['u10.visual.tableView.showCards']).toBe('View as cards');
    expect(SHELL_MESSAGES.ko['u10.visual.tableView.nowCards']).toBe('카드로 바뀜');
    expect(SHELL_MESSAGES.en['u10.visual.tableView.nowCards']).toBe('Now showing cards');
  });

  it('names the organization list in demo scene 1 in both languages (BR393.2)', () => {
    expect(U7_MESSAGES.ko['u7.scene.1.highlight']).toBe('조직 목록');
    expect(U7_MESSAGES.en['u7.scene.1.highlight']).toBe('organization list');
    expect(U7_MESSAGES.ko['u7.scene.1.notes']).toContain(
      '조직 목록은 조직마다 프로젝트와 인텐트 수',
    );
    expect(U7_MESSAGES.en['u7.scene.1.notes']).toContain(
      'shows the project and intent counts of each organization',
    );
  });
});
