// U20 trace-state judgement (BR123.1, C38; NFR2.201, NFR6.201, NFR1.205; AC7.3.1-AC7.3.4):
// the full decision table in evaluation order (none -> not-yet -> traced), the PATH-based
// code-generation predicate with adversarial inputs (all false), and the documented boundary -
// a code-generation file lost to the cap or a read failure counts as absent. This file owns
// the trace-state.ts 95% path target (NFR9.202).
// U26 (BR241.2-BR241.5, C46; NFR6.261, NFR9.261): the table grows to four values - the one
// changed cell (completed + trace + no code-generation file + certain read) is before-tracing,
// replacing U20 AC7.3.2 for that cell only - and the read-uncertainty derivation's boundary
// inputs live here too, so the U20-scoped run alone still covers the whole file (the path
// target stays owned by u20-trace-chain).
import { describe, expect, it } from 'vitest';
import { TRACE_STATES } from '../../../src/shared/contracts/index.ts';
import {
  decideTraceState,
  deriveCodeGenReadUncertain,
  isCodeGenTraceabilityPath,
} from '../../../src/server/u9-traceability/trace-state.ts';

const CG = 'construction/u1-api/code-generation/traceability.json';
/** A workspace-relative intent folder, the shape readIntentTrace writes issue paths in. */
const DIR = 'aidlc/spaces/default/intents/261101-made-up';
const at = (rel: string): string => (rel === '' ? DIR : `${DIR}/${rel}`);
const issue = (rel: string, reason: string) => ({ filePath: at(rel), reason });

describe('U20 decideTraceState (BR123.1, U26 BR241.2)', () => {
  it('decides the full table in order: none, then not-yet, then before-tracing, then traced (C38, C46)', () => {
    const cases: Array<[boolean, boolean, boolean, boolean, string]> = [
      // [completed, hasTrace, hasCodeGenTraceability, codeGenReadUncertain, expected]
      [false, false, false, false, 'none'],
      [false, false, true, false, 'none'], // no trace file wins over everything (evaluation order)
      [true, false, false, false, 'none'],
      [true, false, true, false, 'none'],
      [false, false, false, true, 'none'],
      [false, false, true, true, 'none'],
      [true, false, false, true, 'none'],
      [true, false, true, true, 'none'],
      [false, true, false, false, 'not-yet'], // in-flight and no unit has a code-generation file
      [false, true, false, true, 'not-yet'], // BR241.5: the in-flight judgement is unchanged
      [false, true, true, false, 'traced'], // AC7.3.3: in-flight with a code-generation file
      [false, true, true, true, 'traced'],
      // U26 BR241.2 replaces U20 AC7.3.2 ("a completed intent keeps the chain judgement") for
      // this one cell only: completed + trace + no code-generation file + certain read.
      [true, true, false, false, 'before-tracing'],
      [true, true, false, true, 'traced'], // BR241.5: a read problem may have hidden the file
      [true, true, true, false, 'traced'], // BR241.3: a code-generation file is never before-tracing
      [true, true, true, true, 'traced'],
    ];
    for (const [
      completed,
      hasTrace,
      hasCodeGenTraceability,
      codeGenReadUncertain,
      expected,
    ] of cases) {
      expect(
        decideTraceState({ completed, hasTrace, hasCodeGenTraceability, codeGenReadUncertain }),
        `completed=${completed} hasTrace=${hasTrace} hasCG=${hasCodeGenTraceability} uncertain=${codeGenReadUncertain}`,
      ).toBe(expected);
    }
  });

  it('never throws and always answers one of the four contract values (NFR6.201, NFR6.261)', () => {
    expect(TRACE_STATES).toEqual(['traced', 'not-yet', 'none', 'before-tracing']);
    for (const completed of [true, false]) {
      for (const hasTrace of [true, false]) {
        for (const hasCodeGenTraceability of [true, false]) {
          for (const codeGenReadUncertain of [true, false]) {
            const state = decideTraceState({
              completed,
              hasTrace,
              hasCodeGenTraceability,
              codeGenReadUncertain,
            });
            expect(TRACE_STATES).toContain(state);
            // BR241.3: a code-generation file is never before-tracing, whatever the rest says.
            if (hasCodeGenTraceability) expect(state).not.toBe('before-tracing');
          }
        }
      }
    }
  });

  it('treats a code-generation file lost to the cap or a read failure as absent (NFR1.205)', () => {
    // The judgement sees only the files actually read; the predicate over a set without the
    // code-generation path is false, so an in-flight intent judges not-yet (documented boundary).
    // U26 (BR241.5): the cap leaves a too-many-files issue, so the same read is uncertain and a
    // completed intent stays traced instead of dropping to before-tracing.
    const readPaths = [
      'inception/requirements-analysis/traceability.json',
      'inception/user-stories/traceability.json',
      'construction/u1-api/functional-design/traceability.json',
    ];
    const hasCodeGenTraceability = readPaths.some(isCodeGenTraceabilityPath);
    expect(hasCodeGenTraceability).toBe(false);
    const codeGenReadUncertain = deriveCodeGenReadUncertain(
      [{ filePath: `${DIR}/construction`, reason: 'too-many-files' }],
      DIR,
    );
    expect(codeGenReadUncertain).toBe(true);
    expect(
      decideTraceState({
        completed: false,
        hasTrace: true,
        hasCodeGenTraceability,
        codeGenReadUncertain,
      }),
    ).toBe('not-yet');
    expect(
      decideTraceState({
        completed: true,
        hasTrace: true,
        hasCodeGenTraceability,
        codeGenReadUncertain,
      }),
    ).toBe('traced');
  });
});

describe('U26 deriveCodeGenReadUncertain (BR241.5, NFR6.261)', () => {
  it('is false for no issues, and false when every issue is certainly outside construction', () => {
    expect(deriveCodeGenReadUncertain([], DIR)).toBe(false);
    const outside = [
      issue('inception/user-stories/traceability.json', 'invalid-json'),
      issue('inception/requirements-analysis/traceability.json', 'too-large'),
      issue('inception/application-design/traceability.json', 'unreadable-file'),
      issue('inception', 'unreadable-file'), // the inception folder listing failed
      issue('constructionx/u1-api/code-generation/traceability.json', 'invalid-json'), // near-prefix
    ];
    expect(deriveCodeGenReadUncertain(outside, DIR)).toBe(false);
    // A trailing slash on the intent folder argument changes nothing.
    expect(deriveCodeGenReadUncertain(outside, `${DIR}/`)).toBe(false);
  });

  it('is true for a loss reason below construction/, at construction itself and at the intent folder', () => {
    const below: Array<[string, string]> = [
      [CG, 'unreadable-file'],
      [CG, 'too-large'],
      [CG, 'invalid-json'],
      ['construction/u1-api/functional-design/traceability.json', 'invalid-json'],
      ['construction/build-and-test/build-and-test-summary.md', 'unreadable-file'],
      ['construction/u1-api', 'unsafe-path'], // a unit folder whose real path leaves the root
      ['construction/u1-api', 'unreadable-file'],
      ['construction', 'unreadable-file'], // the construction folder listing failed
      ['', 'unreadable-file'], // the whole intent listing failed (path is the intent folder)
    ];
    for (const [rel, reason] of below) {
      expect(
        deriveCodeGenReadUncertain([issue(rel, reason)], DIR),
        `${reason} ${rel || "''"}`,
      ).toBe(true);
    }
  });

  it('is true for any too-many-files issue, wherever its path points', () => {
    expect(deriveCodeGenReadUncertain([issue('construction', 'too-many-files')], DIR)).toBe(true);
    // The 16 MB budget path names the file it stopped at - an inception file too.
    expect(
      deriveCodeGenReadUncertain(
        [issue('inception/user-stories/traceability.json', 'too-many-files')],
        DIR,
      ),
    ).toBe(true);
  });

  it('is false for issues that leave the file in (broken-line, matrix-row-shape)', () => {
    const kept = [
      issue(CG, 'broken-line'),
      issue('construction/build-and-test/build-and-test-summary.md', 'matrix-row-shape'),
    ];
    expect(deriveCodeGenReadUncertain(kept, DIR)).toBe(false);
  });

  it('is true when an issue path or reason cannot be judged', () => {
    const cannotJudge: unknown[] = [
      issue(CG, 'unsupported-format'), // a reader reason the trace read never gives
      issue(CG, 'made-up-reason'),
      { filePath: at(CG), reason: 7 },
      { filePath: at(CG) }, // no reason
      { reason: 'invalid-json' }, // no path
      { filePath: 42, reason: 'unreadable-file' },
      null,
      'unreadable-file',
      { filePath: CG, reason: 'invalid-json' }, // intent-relative, not workspace-relative
      {
        filePath: 'aidlc/spaces/default/intents/261101-made-up-2/construction',
        reason: 'unreadable-file',
      },
      { filePath: `${DIR}/construction/../inception/x.json`, reason: 'invalid-json' },
      { filePath: `${DIR}/inception//x.json`, reason: 'invalid-json' },
      { filePath: `${DIR}/inception\\..\\construction`, reason: 'invalid-json' },
      { filePath: `${DIR}/./construction`, reason: 'invalid-json' },
    ];
    for (const one of cannotJudge) {
      expect(deriveCodeGenReadUncertain([one], DIR), JSON.stringify(one)).toBe(true);
    }
    // An intent folder argument that cannot be judged makes any issue uncertain.
    expect(deriveCodeGenReadUncertain([issue('inception', 'unreadable-file')], '')).toBe(true);
    expect(deriveCodeGenReadUncertain([issue('inception', 'unreadable-file')], '/')).toBe(true);
    expect(
      deriveCodeGenReadUncertain([issue('inception', 'unreadable-file')], 7 as unknown as string),
    ).toBe(true);
    // Not an array at all: cannot judge.
    expect(deriveCodeGenReadUncertain(null as unknown as unknown[], DIR)).toBe(true);
  });

  it('derives from the whole issue list, not the first 200 an answer carries', () => {
    const harmless = Array.from({ length: 250 }, (_, i) =>
      issue(
        `inception/user-stories/traceability.json`,
        i % 2 === 0 ? 'broken-line' : 'invalid-json',
      ),
    );
    expect(deriveCodeGenReadUncertain(harmless, DIR)).toBe(false);
    // The only loss below construction/ is the 250th issue - past the 200 the view keeps.
    const late = [...harmless.slice(0, 249), issue(CG, 'unreadable-file')];
    expect(late).toHaveLength(250);
    expect(deriveCodeGenReadUncertain(late, DIR)).toBe(true);
    expect(deriveCodeGenReadUncertain(late.slice(0, 200), DIR)).toBe(false);
  });

  it('feeds the judgement: certain reads relax a completed intent, uncertain reads keep it traced (AC6.2.1, AC6.3.2)', () => {
    const base = { completed: true, hasTrace: true, hasCodeGenTraceability: false };
    const certain = deriveCodeGenReadUncertain(
      [issue('inception/user-stories/traceability.json', 'invalid-json')],
      DIR,
    );
    expect(decideTraceState({ ...base, codeGenReadUncertain: certain })).toBe('before-tracing');
    const uncertain = deriveCodeGenReadUncertain([issue(CG, 'unreadable-file')], DIR);
    expect(decideTraceState({ ...base, codeGenReadUncertain: uncertain })).toBe('traced');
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
