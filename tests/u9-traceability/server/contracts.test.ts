// U9 shared shapes (C15-C17, BR91.10): the required field lists follow the typed shapes in
// answer order, the enum values are the contract's, the new read reasons count as unreadable
// records, and the nodePath grammar takes the contract examples and refuses everything else.
import { describe, expect, it } from 'vitest';
import {
  isNodePath,
  MAX_NODE_PATH_LENGTH,
  NODE_PATH_REGEX,
  TRACE_GROUP_IDS,
  TRACE_LIST_REQUIRED_FIELDS,
  TRACE_NODE_KINDS,
  TRACE_NODE_STATUSES,
  TRACE_READ_REASONS,
  TRACE_REQUIRED_FIELDS,
  UNREADABLE_REASONS,
  type FrGauge,
  type NfrGauge,
  type TraceListRow,
  type TraceNodesData,
  type TraceNodeView,
  type TraceView,
} from '../../../src/shared/contracts/index.ts';

const fr: FrGauge = {
  numerator: 1,
  denominator: 2,
  notApplicable: 0,
  cannotJudge: 0,
  inProgress: 0,
  broken: 1,
};
const nfr: NfrGauge = {
  numerator: 1,
  denominator: 1,
  notMet: 0,
  unverified: 0,
  notApplicable: 0,
  unknown: 0,
};
const node: TraceNodeView = {
  nodePath: 'fr:FR1',
  kind: 'fr',
  upstreamId: 'FR1',
  label: 'FR1',
  truncated: false,
  status: 'partial',
  statusDetail: null,
  unitName: null,
  fileKind: null,
  childCount: 0,
  rollup: { numerator: 1, denominator: 2 },
  nextOffset: null,
};

describe('U9 trace contracts (C15-C17)', () => {
  it('lists the C15 and C16 fields in answer order', () => {
    const view: TraceView = {
      intentKey: 'k',
      hasTrace: true,
      gauges: { topFr: fr, subFr: fr, nfr },
      brokenCount: 1,
      readIssueCount: 0,
      readIssues: [],
      readIssuesTruncated: false,
      unknownValueCount: 0,
      roots: [node],
    };
    const nodes: TraceNodesData = { nodePath: 'fr:FR1', children: [], total: 0, nextOffset: null };
    expect(Object.keys(view)).toEqual(TRACE_REQUIRED_FIELDS.TraceView);
    expect(Object.keys(node)).toEqual(TRACE_REQUIRED_FIELDS.TraceNodeView);
    expect(Object.keys(fr)).toEqual(TRACE_REQUIRED_FIELDS.FrGauge);
    expect(Object.keys(nfr)).toEqual(TRACE_REQUIRED_FIELDS.NfrGauge);
    expect(Object.keys(nodes)).toEqual(TRACE_REQUIRED_FIELDS.TraceNodesData);
  });

  it('lists the C17 fields every row has; gauges only with trace records', () => {
    const withTrace: TraceListRow = {
      intentKey: 'k',
      label: 'l',
      orgName: null,
      projectName: 'p',
      spaceName: 's',
      hasTrace: true,
      completed: false,
      topFr: fr,
      subFr: fr,
      nfrMet: nfr,
      brokenCount: 1,
    };
    const { topFr: _t, subFr: _s, nfrMet: _n, ...without } = withTrace;
    expect(Object.keys(without)).toEqual(TRACE_LIST_REQUIRED_FIELDS);
    expect(TRACE_LIST_REQUIRED_FIELDS).not.toContain('topFr');
  });

  it('has the contract enum values and counts the new reasons as unreadable records', () => {
    expect(TRACE_NODE_KINDS).toEqual([
      'fr',
      'sub-fr',
      'story',
      'component',
      'unit',
      'ac',
      'br',
      'nfr',
      'nfr-detail',
      'verdict',
      'file',
      'group',
    ]);
    expect(TRACE_NODE_STATUSES).toHaveLength(12);
    expect(TRACE_NODE_STATUSES).toEqual(expect.arrayContaining(['unit-not-found', 'unverified']));
    expect(TRACE_GROUP_IDS).toEqual(['team-targets', 'orphan-nfr-detail', 'unknown-story-ac']);
    expect(TRACE_READ_REASONS).toHaveLength(7);
    // C15: the four reasons U9 adds count in the read status (unsafe-path never did).
    for (const reason of ['too-large', 'invalid-json', 'matrix-row-shape', 'too-many-files']) {
      expect(TRACE_READ_REASONS).toContain(reason);
      expect(UNREADABLE_REASONS).toContain(reason);
    }
  });

  it('accepts the C16 grammar and refuses the rest (vectors)', () => {
    const good = [
      'fr:FR2/sub-fr:FR2.1/story:US2.1/ac:AC2.1.2@u12-dashboard-hero/file:src%2Fserver%2Fu8-reports-analytics%2Fhero.ts@u12-dashboard-hero',
      'group:team-targets/verdict:T-NFR6.22',
      `h:${'A'.repeat(42)}_`,
      'nfr:NFR1/nfr-detail:NFR1.1@u1-a~b',
    ];
    for (const value of good) expect(isNodePath(value), value).toBe(true);
    const bad = [
      '',
      'fr:FR 1',
      'FR:FR1',
      'fr:FR1/',
      '/fr:FR1',
      'fr:FR1@',
      'fr:FR1/sub-fr:FR1.1@a@b',
      `h:${'A'.repeat(42)}`,
      `h:${'A'.repeat(43)}/fr:FR1`,
      'xyz:FR1',
      '../etc/passwd',
      `fr:${'A'.repeat(MAX_NODE_PATH_LENGTH)}`,
    ];
    for (const value of bad) expect(isNodePath(value), value).toBe(false);
    // An unknown kind passes the pattern but not the kind list.
    expect(NODE_PATH_REGEX.test('xyz:FR1')).toBe(true);
  });
});
