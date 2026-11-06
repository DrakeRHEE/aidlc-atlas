// U9 nodePath and texts (BR91.10, C16; AC1.2.3, AC1.2.5): paths follow the grammar, the same
// records give the same paths, a path over 512 characters is the h: form (indexed both ways), a
// child below a long parent is built from the parent's long path, record IDs are percent-encoded
// and texts are cut to the contract limits with truncated.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { isNodePath, MAX_NODE_PATH_LENGTH } from '../../../src/shared/contracts/index.ts';
import {
  buildChain,
  longPathOf,
  nodePathOf,
  pct,
  type TraceNode,
} from '../../../src/server/u9-traceability/chain/index.ts';
import { checklist, records, reqFile, row, stageFile } from '../fixtures/chain-input.ts';

const PLAN = checklist(['user-stories', 'functional-design', 'code-generation']);

function every(roots: readonly TraceNode[]): TraceNode[] {
  const out: TraceNode[] = [];
  const visit = (n: TraceNode): void => {
    out.push(n);
    n.children.forEach(visit);
  };
  roots.forEach(visit);
  return out;
}

const sample = () =>
  records([
    reqFile([
      ['FR1', 'f'],
      ['FR1.1', 'f', 'FR1'],
      ['NFR1', 'n'],
    ]),
    stageFile('user-stories', [['FR1.1', 'OK', 'US1.1']]),
    stageFile('functional-design', [['AC1.1.1', 'OK', "BR1 (it's) *"]], 'u1-a'),
    stageFile('code-generation', [['AC1.1.1', 'OK', 'src/a b!.ts, tests/한글.test.ts']], 'u1-a'),
  ]);

describe('U9 nodePath (BR91.10)', () => {
  it('builds every path in the C16 grammar, units always with @', () => {
    const chain = buildChain(sample(), PLAN, 'x');
    for (const node of every(chain.roots))
      expect(isNodePath(node.nodePath), node.nodePath).toBe(true);
    expect(row(chain, 'ac', 'AC1.1.1').nodePath).toBe(
      'fr:FR1/sub-fr:FR1.1/story:US1.1/ac:AC1.1.1@u1-a',
    );
    expect(row(chain, 'nfr', 'NFR1').nodePath).toBe('nfr:NFR1');
  });

  it('gives the same records the same paths after a new read (not positions)', () => {
    const a = every(buildChain(sample(), PLAN, 'x').roots).map((n) => n.nodePath);
    const b = every(buildChain(sample(), PLAN, 'x').roots).map((n) => n.nodePath);
    expect(b).toEqual(a);
    expect(new Set(a).size).toBe(a.length);
  });

  it("uses 'h:' + base64url(SHA-256) above 512 characters and indexes both forms", () => {
    const id = 'X'.repeat(600);
    const long = longPathOf(null, 'fr', id, null);
    const hashed = nodePathOf(long);
    expect(hashed).toBe(`h:${createHash('sha256').update(long).digest('base64url')}`);
    expect(hashed).toHaveLength(45);
    expect(nodePathOf('fr:FR1')).toBe('fr:FR1');
    const chain = buildChain(records([reqFile([[id, 'f']])]), PLAN, 'x');
    const node = chain.roots[0]!;
    expect(node.nodePath).toBe(hashed);
    expect(chain.byPath.get(hashed)).toBe(node);
    expect(chain.byPath.get(long)).toBe(node);
  });

  it('builds a child below a long parent from the long path, so it matches the grammar too', () => {
    const top = `FR${'9'.repeat(520)}`;
    const chain = buildChain(
      records([
        reqFile([
          [top, 'f'],
          ['FR1.1', 'f', top],
        ]),
        stageFile('user-stories', [['FR1.1', 'N/A', 'later']]),
      ]),
      PLAN,
      'x',
    );
    const sub = chain.roots[0]!.children[0]!;
    expect(sub.longPath).toBe(`${chain.roots[0]!.longPath}/sub-fr:FR1.1`);
    expect(sub.nodePath.startsWith('h:')).toBe(true);
    expect(isNodePath(sub.nodePath)).toBe(true);
    expect(sub.nodePath).not.toContain('/');
  });

  it("percent-encodes IDs: ! * ' ( ) as well, only [A-Za-z0-9%._~-] remain", () => {
    expect(pct("BR1 (it's) *!")).toBe('BR1%20%28it%27s%29%20%2A%21');
    expect(pct('src/a.ts')).toBe('src%2Fa.ts');
    expect(pct('')).toBe('~');
    expect(/^[A-Za-z0-9%._~-]+$/.test(pct('한글 \u{1F600} \uD800'))).toBe(true);
    expect(MAX_NODE_PATH_LENGTH).toBe(512);
  });

  it('cuts label at 500, upstreamId at 200 and statusDetail at 300 characters with truncated', () => {
    const id = 'A'.repeat(600);
    const chain = buildChain(
      records([
        reqFile([
          [id, 'f'],
          ['FR2', 'f'],
        ]),
        stageFile('user-stories', [['FR2', 'N/A', 'd'.repeat(400)]]),
      ]),
      PLAN,
      'x',
    );
    const [big, small] = chain.roots;
    expect([big!.label.length, big!.upstreamId?.length, big!.truncated]).toEqual([500, 200, true]);
    const marker = small!.children[0]!;
    expect([marker.statusDetail?.length, marker.truncated]).toEqual([300, true]);
    expect(small!.truncated).toBe(false);
  });
});
