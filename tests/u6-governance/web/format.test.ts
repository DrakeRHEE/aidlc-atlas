// U6 display helpers without a DOM (BR47.1, BR46.2, C19-4, NFR2.34): state icons and words,
// reason sentences, version words and address encoding.
import { describe, expect, it } from 'vitest';
import { formatMessage } from '../../../src/web/app-shell/messages.ts';
import {
  intentVersionText,
  lineText,
  reasonOfCode,
  reasonText,
  stateOfCode,
  unknownSummary,
  versionText,
} from '../../../src/web/u6-governance/format.ts';
import { U6_MESSAGES } from '../../../src/web/u6-governance/messages.ts';
import {
  documentsHref,
  intentHref,
  pluginsHref,
  readPluginsLocation,
} from '../../../src/web/u6-governance/paths.ts';

const t = (key: string, params?: Readonly<Record<string, string | number>>) =>
  formatMessage(U6_MESSAGES.ko[key] ?? key, params);

describe('U6 display helpers', () => {
  it('draws the five states with an icon and words, and the harness in brackets', () => {
    expect(['e', 'd', 'n', 'u', 'x'].map((c) => lineText(t, stateOfCode(c), 'claude'))).toEqual([
      '● 켜짐 (Claude Code)',
      '◐ 설치됨·꺼짐 (Claude Code)',
      '○ 미적용 (Claude Code)',
      '? 확인 불가 (Claude Code)',
      '— 제공 안 함 (Claude Code)',
    ]);
    expect(lineText(t, 'unknown', 'kiro')).toBe('? 확인 불가 (Kiro)');
    expect(lineText(t, 'unknown', 'unknown')).toBe('? 확인 불가 (하니스 모름)');
    expect(stateOfCode('zz')).toBe('unknown');
  });

  it('turns reason codes into sentences, naming the unreadable file', () => {
    expect(reasonOfCode('nf')).toBe('no-harness-folder');
    expect(reasonOfCode(undefined)).toBeNull();
    expect(reasonText(t, 'no-harness-folder', null)).toBe('하니스 폴더가 없습니다');
    expect(reasonText(t, 'settings-unreadable', '.claude/settings.json')).toBe(
      '설정 파일을 읽을 수 없습니다: .claude/settings.json',
    );
    expect(reasonText(t, 'harness-unsupported', null)).toBe(
      '이 하니스의 플러그인 설정은 아직 읽지 않습니다',
    );
    expect(
      unknownSummary(t, {
        'no-harness-folder': 2,
        'settings-unreadable': 1,
        'unknown-harness': 0,
        'harness-unsupported': 3,
      }),
    ).toBe(
      '확인 불가 6칸: 하니스 폴더 없음 2 · 설정 파일을 읽을 수 없음 1 · 아직 읽지 않는 하니스 3',
    );
    expect(
      unknownSummary(t, {
        'no-harness-folder': 0,
        'settings-unreadable': 0,
        'unknown-harness': 0,
        'harness-unsupported': 0,
      }),
    ).toBeNull();
  });

  it('writes versions, a missing one and an unreadable stamp', () => {
    expect(versionText(t, '2.11.2')).toBe('2.11.2');
    expect(versionText(t, null)).toBe('버전 정보 없음');
    expect(versionText(t, null, true)).toBe('버전 표식을 읽을 수 없습니다');
  });

  it("writes an intent's estimate as one version or a → b (C19-4)", () => {
    const base = { intentKey: 'k', harness: 'claude', isEstimate: true as const };
    expect(
      intentVersionText(t, {
        ...base,
        versionAtStart: '2.10.4',
        versionAtEnd: '2.11.2',
        basis: 'history',
      }),
    ).toBe('2.10.4 → 2.11.2 (추정)');
    expect(
      intentVersionText(t, {
        ...base,
        versionAtStart: '2.11.2',
        versionAtEnd: '2.11.2',
        basis: 'history',
      }),
    ).toBe('버전 2.11.2 (추정)');
    expect(
      intentVersionText(t, {
        ...base,
        versionAtStart: null,
        versionAtEnd: '2.11.2',
        basis: 'history-after-start',
      }),
    ).toBe('버전 2.11.2 (추정)');
    expect(
      intentVersionText(t, { ...base, versionAtStart: null, versionAtEnd: null, basis: 'none' }),
    ).toBe('버전 정보 없음');
  });

  it('encodes keys and filters in the addresses (NFR2.34)', () => {
    const key = 'path:/work/a b&c?d#e';
    expect(intentHref(key)).toBe(`/intents/${encodeURIComponent(key)}`);
    expect(documentsHref('github.com/o/r/default')).toBe(
      '/documents?spaceKey=github.com%2Fo%2Fr%2Fdefault',
    );
    expect(documentsHref()).toBe('/documents');
    const href = pluginsHref({ tab: 'status', projectKey: key, page: 2 });
    expect(href).toBe(
      `/plugins?tab=status&projectKey=${new URLSearchParams({ k: key }).toString().slice(2)}&page=2`,
    );
    expect(readPluginsLocation(new URL(href, 'http://x').searchParams)).toEqual({
      tab: 'status',
      projectKey: key,
      page: 2,
    });
    expect(pluginsHref({ tab: 'aidlc', page: 1 })).toBe('/plugins');
    expect(readPluginsLocation(new URLSearchParams('tab=nope&page=-3'))).toEqual({
      tab: 'aidlc',
      page: 1,
    });
    // U16 (BR128.1): an old ?tab=catalog link lands on the in-house tool tab.
    expect(readPluginsLocation(new URLSearchParams('tab=catalog')).tab).toBe('internal');
  });
});
