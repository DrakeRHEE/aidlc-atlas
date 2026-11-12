// The AI-DLC adoption texts without a DOM (BR126.4, BR128.1, FR9): the new state and reason
// codes decode, each cell line turns into its symbol + words pair, and the FR9 project-cell
// sentence is built from the adoption summary.
import { describe, expect, it } from 'vitest';
import {
  PLUGIN_TYPE_CODES,
  STATE_CODES,
  REASON_CODES,
} from '../../../src/shared/contracts/index.ts';
import { formatMessage } from '../../../src/web/app-shell/messages.ts';
import {
  adoptionStateText,
  adoptionSummaryText,
  adoptionTypeTexts,
  adoptionVersionText,
  lineText,
  reasonOfCode,
  stateOfCode,
  unknownSummary,
} from '../../../src/web/u6-governance/format.ts';
import { U6_MESSAGES } from '../../../src/web/u6-governance/messages.ts';

const t = (key: string, params?: Readonly<Record<string, string | number>>) =>
  formatMessage(U6_MESSAGES.ko[key] ?? key, params);

describe('U16 adoption codes', () => {
  it('decodes the appended state and reason codes (C33)', () => {
    expect(STATE_CODES['composed-disabled']).toBe('c');
    expect(REASON_CODES['record-unreadable']).toBe('ru');
    expect(stateOfCode('c')).toBe('composed-disabled');
    expect(reasonOfCode('ru')).toBe('record-unreadable');
    expect(lineText(t, 'composed-disabled', 'claude')).toBe('◐ 합성됨·꺼짐 (Claude Code)');
    expect(unknownSummary(t, { 'record-unreadable': 2 })).toBe(
      '확인 불가 2칸: 기록을 읽을 수 없음 2',
    );
    expect(Object.values(PLUGIN_TYPE_CODES)).toEqual(['s', 'o', 'b', 'x', '?']);
  });
});

describe('U16 adoption cell texts', () => {
  it('writes the state line of every state', () => {
    expect(adoptionStateText(t, { h: 'claude', s: 'e', v: '0.1.0' })).toEqual({
      state: 'enabled',
      text: '켜짐 0.1.0',
    });
    expect(adoptionStateText(t, { h: 'claude', s: 'c', v: '0.2.0' })).toEqual({
      state: 'composed-disabled',
      text: '합성됨·꺼짐 0.2.0',
    });
    expect(adoptionStateText(t, { h: 'claude', s: 'n' })).toEqual({
      state: 'not-applied',
      text: '미합성',
    });
    expect(
      adoptionStateText(t, { h: 'claude', s: 'u', r: 'ru', f: 'tools/data/harness.json' }),
    ).toEqual({
      state: 'unknown',
      text: '확인 불가 — 기록을 읽을 수 없습니다: tools/data/harness.json',
    });
    // The cell detail may name the file the short line left out.
    expect(
      adoptionStateText(t, { h: 'claude', s: 'u', r: 'ru' }, 'tools/data/harness.json').text,
    ).toContain('tools/data/harness.json');
    // An unknown line without a reason code says nothing more than 확인 불가.
    expect(adoptionStateText(t, { h: 'claude', s: 'u' }).text).toBe('확인 불가 — ');
  });

  it('writes the version line only for a difference or an unknown authored version', () => {
    expect(adoptionVersionText(t, { h: 'claude', s: 'e', m: 'diff', a: '0.2.0' })).toEqual({
      state: 'version-diff',
      text: '버전 다름(저작 0.2.0)',
    });
    expect(adoptionVersionText(t, { h: 'claude', s: 'e', m: 'unknown' })).toEqual({
      state: 'version-unknown',
      text: '저작 버전 모름',
    });
    expect(adoptionVersionText(t, { h: 'claude', s: 'e', m: 'same' })).toBeNull();
    expect(adoptionVersionText(t, { h: 'claude', s: 'n' })).toBeNull();
    // A diff without the authored version still reads as a difference.
    expect(adoptionVersionText(t, { h: 'claude', s: 'e', m: 'diff' })?.text).toBe(
      '버전 다름(저작 )',
    );
  });

  it('writes the type add-ons of each FR5.4 type', () => {
    expect(
      adoptionTypeTexts(t, { h: 'claude', s: 'e', t: 's', g: ['prd-doc-generate|operation'] }),
    ).toEqual([{ state: null, text: '더한 단계: prd-doc-generate (operation)' }]);
    expect(adoptionTypeTexts(t, { h: 'claude', s: 'e', t: 'o' })).toEqual([
      { state: 'effect-unknown', text: '오버레이 효과는 기록에서 확인할 수 없음' },
    ]);
    expect(adoptionTypeTexts(t, { h: 'claude', s: 'e', t: 'b', g: ['x|construction'] })).toEqual([
      { state: null, text: '더한 단계: x (construction)' },
      { state: 'effect-unknown', text: '오버레이 효과는 기록에서 확인할 수 없음' },
    ]);
    expect(adoptionTypeTexts(t, { h: 'claude', s: 'e', t: 'x' })).toEqual([
      { state: 'effect-unknown', text: '효과는 기록에서 확인할 수 없음' },
    ]);
    expect(adoptionTypeTexts(t, { h: 'claude', s: 'e', t: '?' })).toEqual([
      { state: 'effect-unknown', text: '효과는 기록에서 확인할 수 없음' },
    ]);
    // A stage whose phase is unknown shows the slug alone.
    expect(adoptionTypeTexts(t, { h: 'claude', s: 'e', t: 's', g: ['lonely|'] })[0]?.text).toBe(
      '더한 단계: lonely',
    );
    // An unknown cell carries no add-on.
    expect(adoptionTypeTexts(t, { h: 'claude', s: 'u', r: 'nf', t: 's' })).toEqual([]);
  });
});

describe('U16 project cell sentence (FR9)', () => {
  it('writes the applied plugins, a version difference and the off count', () => {
    expect(
      adoptionSummaryText(t, {
        enabled: [
          { name: 'prd-doc', version: '0.1.0', versionMark: 'diff', authoredVersion: '0.2.0' },
          { name: 'design-handoff', version: '0.1.0', versionMark: 'same' },
        ],
        disabledCount: 1,
        unknown: false,
      }),
      // U37 (BR375.3): the plain-text summary has no warning sign (an emoji) any more.
    ).toBe('적용 2개 · prd-doc 0.1.0 버전 다름(저작 0.2.0), design-handoff 0.1.0 · 꺼짐 1개');
    expect(adoptionSummaryText(t, { enabled: [], disabledCount: 0, unknown: true })).toBe(
      '확인 불가',
    );
    expect(adoptionSummaryText(t, { enabled: [], disabledCount: 2, unknown: false })).toBe(
      '꺼짐 2개',
    );
    expect(adoptionSummaryText(t, { enabled: [], disabledCount: 0, unknown: false })).toBe(
      '적용 0개',
    );
    expect(adoptionSummaryText(t, undefined)).toBe('');
  });
});
