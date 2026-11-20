import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U45 the report section as lines (functional-spec.md section 4.3; BR451.1, BR451.5, BR452.1;
// NFR2.451; performance-design.md PD-3): the seven states and their one line, the shown lines
// (the two times in the report zone, the changed line, the summary or its dropped line, the
// verdict, the numbered sentences with their evidence ids, the dropped count), the signature
// (time zone, state and the answer; the same generating answer keeps it) and no Markdown sign in
// any line. Pure (no DOM); made-up answers only.
import { describe, expect, it } from 'vitest';
import type {
  BriefingSentence,
  BriefingState,
  BriefingView,
} from '../../../src/shared/contracts/index.ts';
import { formatMessage, type Translate } from '../../../src/web/app-shell/messages.ts';
import { REPORT_MESSAGES } from '../../../src/web/u11-briefing/report/report-messages.ts';
import {
  exportOf,
  sectionOf,
  type ReportFetch,
} from '../../../src/web/u11-briefing/report/report-section.ts';

const tOf =
  (lang: 'ko' | 'en'): Translate =>
  (key, params) =>
    formatMessage(REPORT_MESSAGES[lang][key] ?? key, params);
const t = tOf('ko');
const ZONE = 'Asia/Seoul';

const sentence = (text: string, ...ids: string[]): BriefingSentence => ({
  text,
  evidence: ids.map((factId) => ({
    factId,
    label: 'checkout',
    value: 1,
    unit: 'count',
    source: 'u3.progress',
  })),
});

const view = (more: Partial<BriefingView> = {}): BriefingView => ({
  packHash: 'p'.repeat(64),
  generatedAt: '2026-11-04T00:12:00.000Z',
  model: 'fake',
  asOf: '2026-11-04T00:00:00.000Z',
  estimatedCostCents: null,
  inputTokens: 1,
  outputTokens: 1,
  summary: sentence('결정 대기 2건이 있습니다.', 'f-3', 'f-12'),
  verdict: 'watch',
  items: [sentence('안건 하나', 'f-21'), sentence('안건 둘', 'f-22')],
  anomalyNotes: [sentence('특이점 하나', 'f-30')],
  nextDecisions: [sentence('다음 결정 하나')],
  droppedCount: 1,
  allDropped: false,
  ...more,
});

const answer = (more: Partial<BriefingState> = {}): BriefingState => ({
  scope: { kind: 'org', label: 'organization' },
  lang: 'ko',
  state: 'done',
  packHash: 'p'.repeat(64),
  sample: false,
  dataChanged: false,
  briefing: view(),
  ...more,
});

const of = (fetched: ReportFetch, zone = ZONE, translate = t, lang: 'ko' | 'en' = 'ko') =>
  sectionOf(fetched, translate, zone, lang);
const texts = (fetched: ReportFetch) => of(fetched).lines.map((l) => [l.label, l.text]);

describe('U45 report section states (BR452.1, functional-spec.md 4.3)', () => {
  it('gives each of the seven states its one line', () => {
    const one = (fetched: ReportFetch) => [of(fetched).state, texts(fetched)];
    expect(one({ answer: null, failed: false })).toEqual([
      'loading',
      [['', '조직 브리핑을 불러오는 중입니다']],
    ]);
    expect(one({ answer: null, failed: true })).toEqual([
      'unavailable',
      [['', '조직 브리핑을 불러오지 못했습니다']],
    ]);
    const noneYet = [['', '조직 브리핑이 아직 없습니다 — 대시보드에서 만들 수 있습니다']];
    for (const a of [
      answer({ state: 'ready', briefing: undefined }),
      answer({ state: 'failed', briefing: undefined, outcome: { code: 'timeout' } }),
      answer({ state: 'off', sample: true, briefing: undefined, packHash: '' }),
      answer({ state: 'blocked', briefing: undefined }),
    ]) {
      expect(one({ answer: a, failed: false })).toEqual(['none-yet', noneYet]);
    }
    expect(
      one({ answer: answer({ state: 'generating', briefing: undefined }), failed: false }),
    ).toEqual(['generating', [['', '조직 브리핑을 만드는 중입니다']]]);
    expect(
      one({ answer: answer({ state: 'off', briefing: undefined, packHash: '' }), failed: false }),
    ).toEqual(['off', [['', '브리핑이 꺼져 있습니다']]]);
    const allDropped = answer({ briefing: view({ allDropped: true, droppedCount: 4, items: [] }) });
    expect(one({ answer: allDropped, failed: false })).toEqual([
      'not-made',
      [['', '조직 브리핑을 만들지 못했습니다 — 버린 문장 4개']],
    ]);
  });

  it('writes the shown lines in order with their evidence ids (BR451.1, BR451.5)', () => {
    const s = of({ answer: answer({ dataChanged: true }), failed: false });
    expect(s.state).toBe('shown');
    expect([s.title, s.badge, s.evidenceWord]).toEqual(['조직 브리핑', 'AI 생성', '근거']);
    expect(s.lines.map((l) => l.label)).toEqual([
      '브리핑 기준 시각',
      '만든 시각',
      '',
      '요약',
      '판정',
      '안건 1',
      '안건 2',
      '특이점 1',
      '다음 결정 1',
      '버린 문장',
    ]);
    expect(s.lines[2]!.text).toBe('이 브리핑 뒤로 데이터가 바뀌었습니다');
    expect(s.lines[3]).toEqual({
      label: '요약',
      text: '결정 대기 2건이 있습니다.',
      evidenceIds: ['f-3', 'f-12'],
    });
    expect(s.lines[4]!.text).toBe('주의');
    expect(s.lines[5]!.evidenceIds).toEqual(['f-21']);
    expect(s.lines[8]!.evidenceIds).toEqual([]);
    expect(s.lines[9]!.text).toBe('1개');
    // Without dataChanged there is no changed line.
    expect(of({ answer: answer(), failed: false }).lines).toHaveLength(9);
  });

  it('writes the dropped-summary line and the four verdict words (an unknown one as it is)', () => {
    const dropped = of({ answer: answer({ briefing: view({ summary: null }) }), failed: false });
    expect(dropped.lines[2]).toEqual({
      label: '요약',
      text: '요약 문장은 근거와 맞지 않아 버렸습니다',
      evidenceIds: [],
    });
    const verdicts = ['on-track', 'watch', 'at-risk', 'unclear', 'sideways'].map(
      (verdict) =>
        of({ answer: answer({ briefing: view({ verdict }) }), failed: false }).lines[3]!.text,
    );
    expect(verdicts).toEqual(['순조', '주의', '위험', '판단 어려움', 'sideways']);
  });

  it('writes the times in the report zone and the language (en)', () => {
    const seoul = of({ answer: answer(), failed: false }, 'Asia/Seoul').lines[0]!.text;
    const utc = of({ answer: answer(), failed: false }, 'UTC').lines[0]!.text;
    expect(seoul).not.toBe(utc);
    expect(seoul).toContain('9:00');
    const en = of({ answer: answer(), failed: false }, 'UTC', tOf('en'), 'en');
    expect(en.lines.map((l) => l.label).slice(0, 4)).toEqual([
      'Briefing as of',
      'Created at',
      'Summary',
      'Verdict',
    ]);
    expect(en.lines.at(-1)).toEqual({ label: 'Removed sentences', text: '1', evidenceIds: [] });
    expect(en.title).toBe('Organization briefing');
  });
});

describe('U45 report section signature and Markdown signs (PD-3, NFR2.451)', () => {
  it('changes the signature with the time zone and the state, not with a repeated answer', () => {
    const generating = {
      answer: answer({ state: 'generating', briefing: undefined }),
      failed: false,
    };
    const again = { answer: answer({ state: 'generating', briefing: undefined }), failed: false };
    expect(of(generating).signature).toBe(of(again).signature);
    expect(of(generating, 'UTC').signature).not.toBe(of(generating).signature);
    const done = of({ answer: answer(), failed: false });
    expect(done.signature).not.toBe(of(generating).signature);
    expect(of({ answer: answer({ dataChanged: true }), failed: false }).signature).not.toBe(
      done.signature,
    );
    expect(of({ answer: null, failed: false }, ZONE, tOf('en'), 'en').signature).not.toBe(
      of({ answer: null, failed: false }).signature,
    );
  });

  it('adds no Markdown sign to any line and hands the three export fields', () => {
    const s = of({ answer: answer({ dataChanged: true }), failed: false });
    for (const line of s.lines) {
      expect(`${line.label}${line.text}`).not.toMatch(/[#*`[\]|]|^- /);
    }
    const marked = answer({ briefing: view({ items: [sentence('# 제목 *강조* [a](b)', 'f-1')] }) });
    expect(of({ answer: marked, failed: false }).lines[4]!.text).toBe('# 제목 *강조* [a](b)');
    expect(Object.keys(exportOf(s))).toEqual(['title', 'lines', 'evidenceWord']);
    expect(exportOf(s).lines).toBe(s.lines);
  });
});
