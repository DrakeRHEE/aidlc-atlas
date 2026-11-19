import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 dashboard line state (BR446.2, BR446.6; functional-spec.md 6.2; entities.md OrgBriefingLine):
// the nine rows of the table - loading, unavailable, hidden (off in real mode, and off with no
// sample), make, generating, summary, summary-dropped, not-made and failed - each with its
// [브리핑 보기] and team link, and dataChanged on the three done rows only. A pure web file with no
// DOM, so it runs in the server project (U42 / U43 precedent). Made-up answers.
import { describe, expect, it } from 'vitest';
import type { BriefingState, BriefingView } from '../../../src/shared/contracts/index.ts';
import { orgLineOf } from '../../../src/web/u11-briefing/briefing/org-line-state.ts';

const sentence = (text: string) => ({ text, evidence: [] });

function view(overrides: Partial<BriefingView> = {}): BriefingView {
  return {
    packHash: 'a'.repeat(64),
    generatedAt: '2026-11-04T09:10:00.000Z',
    model: 'fake',
    asOf: '2026-11-04T09:00:00.000Z',
    estimatedCostCents: null,
    inputTokens: 10,
    outputTokens: 5,
    summary: sentence('결정 대기 2건이 있습니다.'),
    verdict: 'watch',
    items: [sentence('하나'), sentence('둘'), sentence('셋')],
    anomalyNotes: [],
    nextDecisions: [],
    droppedCount: 0,
    allDropped: false,
    ...overrides,
  };
}

function state(overrides: Partial<BriefingState> = {}): BriefingState {
  return {
    scope: { kind: 'org', label: 'organization' },
    lang: 'ko',
    state: 'ready',
    packHash: 'a'.repeat(64),
    sample: false,
    ...overrides,
  };
}

const done = (v: Partial<BriefingView> = {}, dataChanged = false) =>
  state({ state: 'done', dataChanged, briefing: view(v) });

const row = (s: BriefingState | null, failed = false) => {
  const l = orgLineOf(s, failed);
  return [l.state, l.showOpen, l.showTeamLink];
};

describe('U44 org line state (functional-spec 6.2)', () => {
  it('keeps one line while loading and shows only the team link when the request failed', () => {
    expect(row(null)).toEqual(['loading', false, false]);
    expect(row(null, true)).toEqual(['unavailable', false, true]);
  });

  it('hides the briefing line when off - real mode switched off, or sample mode without a sample', () => {
    expect(row(state({ state: 'off', packHash: '' }))).toEqual(['hidden', false, true]);
    expect(row(state({ state: 'off', packHash: '', sample: true }))).toEqual([
      'hidden',
      false,
      true,
    ]);
  });

  it('offers to make it when ready, and a blocked answer reads as ready', () => {
    expect(row(state())).toEqual(['make', true, true]);
    expect(row(state({ sample: true }))).toEqual(['make', true, true]);
    expect(row(state({ state: 'blocked', outcome: { code: 'count-limit' } }))).toEqual([
      'make',
      true,
      true,
    ]);
  });

  it('says it is being made while generating and that it failed after a failure', () => {
    expect(row(state({ state: 'generating' }))).toEqual(['generating', true, true]);
    expect(row(state({ state: 'failed', outcome: { code: 'timeout' } }))).toEqual([
      'failed',
      true,
      true,
    ]);
  });

  it('shows the summary of a made briefing with no team link', () => {
    const l = orgLineOf(done(), false);
    expect([l.state, l.showOpen, l.showTeamLink, l.summary]).toEqual([
      'summary',
      true,
      false,
      '결정 대기 2건이 있습니다.',
    ]);
  });

  it('says the summary was dropped when it was, still with no team link', () => {
    expect(row(done({ summary: null }))).toEqual(['summary-dropped', true, false]);
  });

  it('says it could not be made with the dropped count when every sentence was dropped', () => {
    const l = orgLineOf(done({ allDropped: true, droppedCount: 7, summary: null }), false);
    expect([l.state, l.showOpen, l.showTeamLink, l.dropped]).toEqual(['not-made', true, true, 7]);
  });

  it('marks dataChanged on the three done rows only', () => {
    expect(orgLineOf(done({}, true), false).dataChanged).toBe(true);
    expect(orgLineOf(done({ summary: null }, true), false).dataChanged).toBe(true);
    expect(orgLineOf(done({ allDropped: true }, true), false).dataChanged).toBe(true);
    expect(orgLineOf(state({ dataChanged: true }), false).dataChanged).toBe(false);
    expect(orgLineOf(done(), false).dataChanged).toBe(false);
  });

  it('reads a done answer without its briefing as ready (nothing to show)', () => {
    expect(row(state({ state: 'done' }))).toEqual(['make', true, true]);
  });

  it('prefers the answer it has over a later failed reload', () => {
    expect(row(done(), true)).toEqual(['summary', true, false]);
  });
});
