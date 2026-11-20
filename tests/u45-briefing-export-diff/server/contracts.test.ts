import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U45 shared contract changes (BR453.3, BR454.1, BR454.2; NFR5.451, NFR6.453; C50, C59): the
// optional BriefingView.diff with its four keys (pseudonymsKept optional), every *_REQUIRED_FIELDS
// list as it was, the report export section shape and the optional slot callback. Made-up values.
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  BRIEFING_REQUIRED_FIELDS,
  type BriefingDiff,
  type BriefingView,
  type ReportExportLine,
  type ReportExportSection,
} from '../../../src/shared/contracts/index.ts';
import type { SlotProps } from '../../../src/web/app-shell/registry.ts';

const view: BriefingView = {
  packHash: 'a'.repeat(64),
  generatedAt: '2026-11-04T09:12:00.000Z',
  model: 'fake',
  asOf: '2026-11-04T09:00:00.000Z',
  estimatedCostCents: null,
  inputTokens: 1,
  outputTokens: 1,
  summary: null,
  verdict: 'watch',
  items: [],
  anomalyNotes: [],
  nextDecisions: [],
  droppedCount: 0,
  allDropped: false,
};

describe('U45 contracts (NFR5.451, BR454.2)', () => {
  it('adds diff as an optional view field; the required lists stay as they were', () => {
    expect(view.diff).toBeUndefined();
    expectTypeOf<BriefingView['diff']>().toEqualTypeOf<BriefingDiff | undefined>();
    expect(BRIEFING_REQUIRED_FIELDS.BriefingView).toEqual([
      'packHash',
      'generatedAt',
      'model',
      'summary',
      'verdict',
      'items',
      'anomalyNotes',
      'nextDecisions',
      'droppedCount',
      'allDropped',
    ]);
    expect(BRIEFING_REQUIRED_FIELDS.BriefingState).toEqual([
      'scope',
      'lang',
      'state',
      'packHash',
      'sample',
    ]);
    expect(BRIEFING_REQUIRED_FIELDS.BriefingSentence).toEqual(['text', 'evidence']);
  });

  it('gives BriefingDiff three keys and an optional pseudonymsKept that is only true', () => {
    const plain: BriefingDiff = {
      previousGeneratedAt: '2026-11-03T09:00:00.000Z',
      newItems: [0],
      goneItems: [{ text: 'billing 막힘이 풀렸습니다.', evidence: [] }],
    };
    const kept: BriefingDiff = { ...plain, pseudonymsKept: true };
    expect(Object.keys(plain)).toEqual(['previousGeneratedAt', 'newItems', 'goneItems']);
    expect(Object.keys(kept)).toEqual([
      'previousGeneratedAt',
      'newItems',
      'goneItems',
      'pseudonymsKept',
    ]);
    expectTypeOf<BriefingDiff['pseudonymsKept']>().toEqualTypeOf<true | undefined>();
    expect({ ...view, diff: plain }.diff.newItems).toEqual([0]);
  });

  it('shapes the report export section and the optional slot callback (C59, ADR-U45-1)', () => {
    const line: ReportExportLine = { label: '요약', text: '두 건', evidenceIds: ['f-3'] };
    const section: ReportExportSection = {
      title: '조직 브리핑',
      lines: [line],
      evidenceWord: '근거',
    };
    expect(Object.keys(section)).toEqual(['title', 'lines', 'evidenceWord']);
    expect(Object.keys(line)).toEqual(['label', 'text', 'evidenceIds']);
    expectTypeOf<SlotProps['onSection']>().toEqualTypeOf<
      ((section: ReportExportSection | null) => void) | undefined
    >();
    expectTypeOf<SlotProps['context']>().toEqualTypeOf<Readonly<Record<string, string>>>();
  });
});
