// U9 status -> shared colour meaning and badge text (C15 대응표, C25; BR93.1; AC1.3.1-AC1.3.6):
// chain statuses map to trace.*, verdict rows to verdict.*, NFR rows judged by verdicts to
// verdict.*, an unknown value to the unknown meaning (never used as a key), and the marker texts.
import { describe, expect, it } from 'vitest';
import { SEMANTIC_MEANINGS } from '../../../src/web/app-shell/visual/colors.ts';
import { U9_MESSAGES } from '../../../src/web/u9-traceability/messages.ts';
import {
  isMarker,
  statusMeaning,
  statusText,
} from '../../../src/web/u9-traceability/status-meaning.ts';
import type { TraceNodeView } from '../../../src/shared/contracts/index.ts';

const ko = U9_MESSAGES.ko;
const t = (key: string, params: Readonly<Record<string, string | number>> = {}): string =>
  (ko[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? ''));
const row = (kind: TraceNodeView['kind'], status: string, statusDetail: string | null = null) => ({
  kind,
  status: status as TraceNodeView['status'],
  statusDetail,
});

describe('U9 status meaning', () => {
  it('maps chain statuses to trace.* and verdict rows to verdict.*', () => {
    for (const s of [
      'linked',
      'partial',
      'broken',
      'deferred',
      'not-applicable',
      'cannot-judge',
      'in-progress',
      'unknown',
      'unit-not-found',
    ]) {
      expect(statusMeaning(row('story', s))).toBe(`trace.${s}`);
    }
    for (const s of ['met', 'not-met', 'unverified', 'not-applicable', 'unknown']) {
      expect(statusMeaning(row('verdict', s))).toBe(`verdict.${s}`);
    }
    // Every meaning used is a VisualKit meaning.
    expect(SEMANTIC_MEANINGS).toContain(statusMeaning(row('verdict', 'met')));
  });

  it('gives NFR rows judged by verdicts the verdict colours, with "판정:" texts', () => {
    expect(statusMeaning(row('nfr', 'not-met'))).toBe('verdict.not-met');
    expect(statusMeaning(row('nfr-detail', 'unverified'))).toBe('verdict.unverified');
    expect(statusMeaning(row('nfr', 'partial'))).toBe('trace.partial');
    expect(statusText(t, row('verdict', 'not-met', 'Not Met'))).toBe('판정: 충족 안 됨');
    expect(statusText(t, row('verdict', 'unverified', 'Unverified'))).toBe('판정: 확인 안 됨');
    expect(statusText(t, row('verdict', 'not-applicable', 'N/A'))).toBe('판정: 해당 없음');
  });

  it('draws a value the screen does not know as unknown, with the value as text only (AC1.3.5)', () => {
    expect(statusMeaning(row('story', 'exploded'))).toBe('trace.unknown');
    expect(statusMeaning(row('verdict', 'Passed?'))).toBe('verdict.unknown');
    expect(statusText(t, row('story', 'exploded'))).toBe('알 수 없는 상태: exploded');
    expect(statusText(t, row('verdict', 'unknown', 'Passed?'))).toBe('알 수 없는 판정: Passed?');
    expect(statusText(t, row('story', 'unknown', 'Partial'))).toBe('알 수 없는 상태: Partial');
  });

  it('writes the marker texts, and "unit folder not found" (AC1.2.6, AC1.3.1-AC1.3.3, AC1.3.6)', () => {
    expect(statusText(t, row('file', 'broken', 'code-generation'))).toBe(
      '끊김: code-generation에 기록 없음',
    );
    expect(statusText(t, row('story', 'cannot-judge', 'user-stories'))).toBe(
      '이 계획에는 user-stories 단계가 없음',
    );
    expect(statusText(t, row('file', 'in-progress', 'code-generation'))).toBe(
      '아직 만들어지지 않은 단계: code-generation',
    );
    expect(statusText(t, row('br', 'deferred', '다음 Bolt'))).toBe('미룸: 다음 Bolt');
    expect(statusText(t, row('story', 'not-applicable', '범위 밖'))).toBe('해당 없음: 범위 밖');
    expect(statusText(t, row('unit', 'unit-not-found', 'U9'))).toBe('단위 폴더를 찾지 못함');
    expect(statusMeaning(row('unit', 'unit-not-found'))).toBe('trace.unit-not-found');
    expect(statusText(t, row('story', 'linked'))).toBe('');
    expect(isMarker({ label: 'code-generation', childCount: 0, kind: 'file' })).toBe(true);
    expect(isMarker({ label: 'src/a.ts', childCount: 0, kind: 'file' })).toBe(false);
  });
});
