// U9 made-up intents for the service and route tests (real record shapes; values made up).
//   linked(n)   - FR1 with subs FR1.1..FR1.n, each reaching code through unit u1-api
//   broken()    - FR1.1 linked, FR1.2 breaking in code generation (counts 2 broken links)
//   wide(n)     - FR1 with n subs whose story links are N/A (a row with n children)
//   badJson()   - linked(1) plus an unreadable functional-design file
import type { IntentSpec } from './u9-setup.ts';
import { summaryMd, traceJson } from './records.ts';

const RA = 'inception/requirements-analysis/traceability.json';
const US = 'inception/user-stories/traceability.json';
const FD = 'construction/u1-api/functional-design/traceability.json';
const CG = 'construction/u1-api/code-generation/traceability.json';
const BT = 'construction/build-and-test/build-and-test-summary.md';

function subs(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `FR1.${i + 1}`);
}

export function linkedFiles(n = 2): Record<string, string> {
  const ids = subs(n);
  return {
    [RA]: traceJson({
      ids: [
        { id: 'FR1', kind: 'functional' },
        ...ids.map((id) => ({ id, kind: 'functional', of: 'FR1' })),
        { id: 'NFR1', kind: 'non-functional' },
      ],
    }),
    [US]: traceJson({ coverage: ids.map((id) => ({ id, target: `US${id.slice(2)}` })) }),
    [FD]: traceJson({
      coverage: ids.map((id) => ({ id: `AC${id.slice(2)}.1`, target: `BR${id.slice(2)}` })),
    }),
    [CG]: traceJson({
      coverage: ids.flatMap((id) => [
        { id: `AC${id.slice(2)}.1`, target: `src/feature/${id}.ts, tests/feature/${id}.test.ts` },
        { id: `BR${id.slice(2)}`, target: `src/feature/${id}.ts` },
      ]),
    }),
    [BT]: summaryMd([
      ['NFR1', 'Met'],
      ['T-CI', 'Met'],
    ]),
  };
}

export const linked = (dirName: string, n = 2, status = 'complete'): IntentSpec => ({
  dirName,
  status,
  files: linkedFiles(n),
});

export function broken(dirName: string): IntentSpec {
  const files = linkedFiles(2);
  files[CG] = traceJson({
    coverage: [
      { id: 'AC1.1.1', target: 'src/feature/FR1.1.ts' },
      { id: 'BR1.1', target: 'src/feature/FR1.1.ts' },
    ],
  });
  return { dirName, files };
}

export function wide(dirName: string, n: number): IntentSpec {
  const ids = subs(n);
  return {
    dirName,
    files: {
      [RA]: traceJson({
        ids: [
          { id: 'FR1', kind: 'functional' },
          ...ids.map((id) => ({ id, kind: 'functional', of: 'FR1' })),
        ],
      }),
      [US]: traceJson({ coverage: ids.map((id) => ({ id, status: 'N/A', target: 'later' })) }),
    },
  };
}

export function badJson(dirName: string): IntentSpec {
  return { dirName, files: { ...linkedFiles(1), [FD]: '{ not json' } };
}

export const empty = (dirName: string, status = 'in-flight'): IntentSpec => ({ dirName, status });
