import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// Build and Test loop-back 2 (test-results.md "Loop-Back Log" 2; BR332.1, BR332.2): the real
// call answered but the app refused it as invalid-output, because U35 toWireSchema leaves the
// length and count limits out of the request schema and the instructions never said them.
//   1. both instruction texts carry the four limit lines once, with the numbers of OUTPUT_LIMITS
//      and no range sign; the versions moved to u33-2 and u44-2.
//   2. each of the eight shape rules is the one name of an output that breaks only it (BR332
//      unchanged: the whole output is still refused).
//   3. the job-done line of an invalid-output gains exactly one key, `shape`, with the rule name
//      (null when the port itself gave invalid-output) and no text, value or id of the answer;
//      other lines keep their field list.
//   4. the eight demo samples still pass the shape check with none left out.
// No network: the port is the test double. Every value is made up.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OUTPUT_LIMITS } from '../../../src/shared/contracts/index.ts';
import {
  BRIEFING_INSTRUCTIONS,
  ORG_BRIEFING_INSTRUCTIONS,
  ORG_PROMPT_VERSION,
  OUTPUT_LIMIT_LINES,
  PROMPT_VERSION,
} from '../../../src/server/u11-briefing/briefing/prompt.ts';
import { parseSampleFile } from '../../../src/server/u11-briefing/briefing/sample-briefings.ts';
import {
  checkShape,
  SHAPE_RULES,
  verifyBriefing,
  type ShapeRule,
} from '../../../src/server/u11-briefing/briefing/verify.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { briefingSetup, settle, spaceScope, testPort } from '../fixtures/briefing-doors.ts';
import { packOf, SAMPLE_EMAIL, SAMPLE_TEXT, sentence, validOutput } from '../fixtures/packs.ts';

const pack = packOf([
  [12, 'hours'],
  [3, 'count'],
]);

describe('loop-back 2: the output limit lines (BR332.1)', () => {
  it('puts the four limit lines once into both texts, before the closing JSON line', () => {
    expect(OUTPUT_LIMIT_LINES).toHaveLength(4);
    for (const text of [BRIEFING_INSTRUCTIONS, ORG_BRIEFING_INSTRUCTIONS]) {
      const lines = text.split('\n');
      for (const limit of OUTPUT_LIMIT_LINES) {
        expect(lines.filter((l) => l === limit)).toHaveLength(1);
      }
      const closing = lines.indexOf(
        'Answer with the JSON object of the output schema and nothing else.',
      );
      expect(lines.slice(closing - 4, closing)).toEqual([...OUTPUT_LIMIT_LINES]);
    }
  });

  it('writes the numbers of OUTPUT_LIMITS only, as words around digits and no range sign', () => {
    const digits = OUTPUT_LIMIT_LINES.map((l) => (l.match(/\d+/g) ?? []).map(Number));
    expect(digits).toEqual([
      [OUTPUT_LIMITS.textMax],
      [OUTPUT_LIMITS.factIdsMax],
      [...OUTPUT_LIMITS.items],
      [OUTPUT_LIMITS.anomalyNotes[1], OUTPUT_LIMITS.nextDecisions[1]],
    ]);
    expect(OUTPUT_LIMIT_LINES.join('\n')).not.toMatch(/[~〜～]|\d\s*-\s*\d/);
    expect(OUTPUT_LIMIT_LINES[2]).toContain(
      `at least ${OUTPUT_LIMITS.items[0]} and at most ${OUTPUT_LIMITS.items[1]}`,
    );
    expect(OUTPUT_LIMIT_LINES[3]).toContain(`at most ${OUTPUT_LIMITS.anomalyNotes[1]} sentences`);
  });

  it('moves both versions, so no earlier real cache entry mixes in', () => {
    expect([PROMPT_VERSION, ORG_PROMPT_VERSION]).toEqual(['u33-2', 'u44-2']);
  });
});

/** One output per rule that breaks that rule and no earlier one. */
function breaking(rule: ShapeRule): unknown {
  const out = validOutput();
  switch (rule) {
    case 'keys':
      return { ...out, extra: 'made-up field' };
    case 'verdict':
      return { ...out, verdict: 'great' };
    case 'summary':
      return { ...out, summary: [out.summary] };
    case 'text-length':
      return { ...out, items: [out.items[0], sentence('가'.repeat(201)), out.items[2]] };
    case 'fact-ids':
      return { ...out, nextDecisions: [sentence('다음 결정', ['f-01'])] };
    case 'items-count':
      return { ...out, items: out.items.slice(0, 2) };
    case 'notes-count':
      return { ...out, anomalyNotes: 'none' };
    case 'decisions-count':
      return { ...out, nextDecisions: Array.from({ length: 4 }, () => sentence('n')) };
  }
}

describe('loop-back 2: the shape rule names (BR332)', () => {
  it('has exactly the eight rule names in checking order', () => {
    expect([...SHAPE_RULES]).toEqual([
      'keys',
      'verdict',
      'summary',
      'text-length',
      'fact-ids',
      'items-count',
      'notes-count',
      'decisions-count',
    ]);
  });

  it.each([...SHAPE_RULES])('names %s for an output that breaks only it', (rule) => {
    const output = breaking(rule);
    expect(checkShape(output)).toEqual({ ok: false, rule });
    expect(verifyBriefing(pack, output)).toEqual({
      ok: false,
      code: 'invalid-output',
      shape: rule,
    });
  });

  it('names the first rule in checking order when several break', () => {
    const out = validOutput();
    const both = { ...out, verdict: 'great', items: out.items.slice(0, 1) };
    expect(checkShape(both)).toEqual({ ok: false, rule: 'verdict' });
    const lists = { ...out, items: out.items.slice(0, 1), nextDecisions: 'none' };
    expect(checkShape(lists)).toEqual({ ok: false, rule: 'items-count' });
    expect(checkShape(out).ok).toBe(true);
  });
});

const PINO = new Set(['level', 'time', 'pid', 'hostname', 'msg']);
const DONE_FIELDS = [
  'event',
  'scopeKind',
  'lang',
  'key',
  'result',
  'code',
  'dropped',
  'ms',
  'inputTokens',
  'outputTokens',
  'estimatedCostCents',
];
const own = (line: Record<string, unknown>) =>
  Object.keys(line)
    .filter((k) => !PINO.has(k))
    .sort();

describe('loop-back 2: the job-done shape key (O1, S5)', () => {
  it('adds only shape to an invalid-output line, a rule name with no answer text', async () => {
    const leaky = {
      ...validOutput(),
      summary: sentence(`${SAMPLE_TEXT} ${SAMPLE_EMAIL} ${'가'.repeat(200)}`, ['f-1']),
    };
    const setup = briefingSetup({
      port: testPort([
        { kind: 'output', output: leaky },
        { kind: 'fail', code: 'credentials' },
      ]),
    });
    const body = async (regenerate: boolean) => ({
      scope: spaceScope,
      lang: 'ko' as const,
      packHash: (await setup.service.state(spaceScope, 'ko')).data.packHash,
      regenerate,
    });
    await setup.service.generate(await body(false));
    await settle();
    await setup.service.generate(await body(true));
    await settle();
    await setup.service.generate(await body(true));
    await settle();
    const done = setup.log.lines().filter((l) => l.event === 'briefing-job-done');
    expect(done.map((l) => [l.code, l.shape])).toEqual([
      ['invalid-output', 'text-length'],
      ['credentials', undefined],
      [null, undefined],
    ]);
    expect(own(done[0]!)).toEqual([...DONE_FIELDS, 'shape'].sort());
    expect(own(done[1]!)).toEqual([...DONE_FIELDS].sort());
    expect(own(done[2]!)).toEqual([...DONE_FIELDS].sort());
    const text = setup.log.text();
    expect([
      text.includes(SAMPLE_TEXT),
      text.includes(SAMPLE_EMAIL),
      text.includes('가가'),
    ]).toEqual([false, false, false]);
  });

  it('writes shape null when the port itself gave invalid-output', async () => {
    const port = testPort();
    port.generate = async () => ({ ok: false, code: 'invalid-output', errorName: null });
    const setup = briefingSetup({ port });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate({ scope: spaceScope, lang: 'ko', packHash, regenerate: false });
    await settle();
    const done = setup.log.lines().filter((l) => l.event === 'briefing-job-done');
    expect(done.map((l) => [l.code, l.shape])).toEqual([['invalid-output', null]]);
    expect(own(done[0]!)).toEqual([...DONE_FIELDS, 'shape'].sort());
  });
});

describe('loop-back 2: the demo samples stay (BR368.5)', () => {
  it('keeps all eight samples through the shape check, none left out', () => {
    const parsed = parseSampleFile(
      readFileSync(join(APP_ROOT, 'demo', 'briefing-samples.json'), 'utf8'),
    );
    expect(parsed.ok && [parsed.samples.size, parsed.dropped]).toEqual([8, 0]);
    if (!parsed.ok) return;
    for (const sample of parsed.samples.values()) {
      expect(checkShape(sample.output).ok).toBe(true);
    }
  });
});
