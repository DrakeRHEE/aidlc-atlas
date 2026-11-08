// U20 trace-state judgement (BR123.1, C38; NFR2.201, NFR6.201, NFR1.205; AC7.3.1-AC7.3.4):
// the full decision table in evaluation order (none -> not-yet -> traced), the PATH-based
// code-generation predicate with adversarial inputs (all false), and the documented boundary -
// a code-generation file lost to the cap or a read failure counts as absent. This file owns
// the trace-state.ts 95% path target (NFR9.202).
import { describe, expect, it } from 'vitest';
import { TRACE_STATES } from '../../../src/shared/contracts/index.ts';
import {
  decideTraceState,
  isCodeGenTraceabilityPath,
} from '../../../src/server/u9-traceability/trace-state.ts';

const CG = 'construction/u1-api/code-generation/traceability.json';

describe('U20 decideTraceState (BR123.1)', () => {
  it('decides the full table in order: none, then not-yet, then traced (C38)', () => {
    const cases: Array<[boolean, boolean, boolean, string]> = [
      // [completed, hasTrace, hasCodeGenTraceability, expected]
      [false, false, false, 'none'],
      [false, false, true, 'none'], // no trace file wins over everything (evaluation order)
      [true, false, false, 'none'],
      [true, false, true, 'none'],
      [false, true, false, 'not-yet'], // in-flight and no unit has a code-generation file
      [false, true, true, 'traced'], // AC7.3.3: in-flight with a code-generation file
      [true, true, false, 'traced'], // AC7.3.2: a completed intent keeps the chain judgement
      [true, true, true, 'traced'],
    ];
    for (const [completed, hasTrace, hasCodeGenTraceability, expected] of cases) {
      expect(
        decideTraceState({ completed, hasTrace, hasCodeGenTraceability }),
        `completed=${completed} hasTrace=${hasTrace} hasCG=${hasCodeGenTraceability}`,
      ).toBe(expected);
    }
  });

  it('never throws and always answers one of the three contract values (NFR6.201)', () => {
    for (const completed of [true, false]) {
      for (const hasTrace of [true, false]) {
        for (const hasCodeGenTraceability of [true, false]) {
          const state = decideTraceState({ completed, hasTrace, hasCodeGenTraceability });
          expect(TRACE_STATES).toContain(state);
        }
      }
    }
  });

  it('treats a code-generation file lost to the cap or a read failure as absent (NFR1.205)', () => {
    // The judgement sees only the files actually read; the predicate over a set without the
    // code-generation path is false, so an in-flight intent judges not-yet (documented boundary).
    const readPaths = [
      'inception/requirements-analysis/traceability.json',
      'inception/user-stories/traceability.json',
      'construction/u1-api/functional-design/traceability.json',
    ];
    const hasCodeGenTraceability = readPaths.some(isCodeGenTraceabilityPath);
    expect(hasCodeGenTraceability).toBe(false);
    expect(decideTraceState({ completed: false, hasTrace: true, hasCodeGenTraceability })).toBe(
      'not-yet',
    );
  });
});

describe('U20 isCodeGenTraceabilityPath (NFR2.201)', () => {
  it('accepts exactly construction/<one-segment>/code-generation/traceability.json', () => {
    expect(isCodeGenTraceabilityPath(CG)).toBe(true);
    expect(
      isCodeGenTraceabilityPath('construction/u20-trace-chain/code-generation/traceability.json'),
    ).toBe(true);
    // The unit name is read from the path - any single non-empty ordinary segment passes.
    expect(isCodeGenTraceabilityPath('construction/x/code-generation/traceability.json')).toBe(
      true,
    );
  });

  it('refuses adversarial path shapes - every one is false', () => {
    const adversarial = [
      'construction/u1-api/code-generation2/traceability.json', // near-prefix stage
      '../construction/u1-api/code-generation/traceability.json', // relative fragment in front
      'construction/../code-generation/traceability.json', // `..` as the unit segment
      'construction/./code-generation/traceability.json', // `.` as the unit segment
      'Construction/u1-api/code-generation/traceability.json', // case difference (folder)
      'construction/u1-api/Code-Generation/traceability.json', // case difference (stage)
      'construction/u1-api/code-generation/Traceability.json', // case difference (file)
      'construction//code-generation/traceability.json', // empty unit segment
      'construction/a/b/code-generation/traceability.json', // another depth (deeper)
      'construction/code-generation/traceability.json', // another depth (shallower)
      'construction\\u1-api\\code-generation\\traceability.json', // backslashes
      '/construction/u1-api/code-generation/traceability.json', // absolute path
      'construction/u1-api/code-generation/traceability.json/', // trailing slash
      'construction/u1-api/code-generation/traceability.json.bak', // another file name
      'construction/u1-api/functional-design/traceability.json', // another stage
      'inception/code-generation/traceability.json', // another root
      '', // empty string
    ];
    for (const path of adversarial) {
      expect(isCodeGenTraceabilityPath(path), path || '(empty)').toBe(false);
    }
  });
});
