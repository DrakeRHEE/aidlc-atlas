// U33 log lines (NFR6.338, NFR6.339, NFR2.334; observability-design.md O1-O4; security-design.md
// S5): the line names, levels and fields; made-up record text put into the scope label, the
// model output and a thrown error never reaches a line; ten GETs and a cached POST write no
// briefing line; the fake switch writes one warn line when on and none when off. Made-up values.
import { describe, expect, it } from 'vitest';
import { briefingModeOf } from '../../../src/server/u11-briefing/briefing/mode.ts';
import { logBriefing } from '../../../src/server/u11-briefing/briefing/service.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { controlledSetup } from '../../u36-briefing-controls/fixtures/controls-setup.ts';
import {
  briefingSetup,
  briefingSnapshot,
  settle,
  spaceScope,
  testPort,
} from '../fixtures/briefing-doors.ts';
import { SAMPLE_EMAIL, SAMPLE_TEXT } from '../fixtures/packs.ts';

const FIELDS: Record<string, string[]> = {
  'briefing-job-started': ['event', 'scopeKind', 'lang', 'facts', 'key'],
  // U35 (OD-1, BR358.1): the job-done line adds the token counts and the estimated cost.
  'briefing-job-done': [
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
  ],
  'briefing-job-joined': ['event', 'scopeKind', 'lang'],
  'briefing-cache-discarded': ['event', 'reason'],
  'briefing-cache-write-failed': ['event', 'errorName', 'errorCode'],
  'briefing-fake-enabled': ['event'],
};
const PINO = new Set(['level', 'time', 'pid', 'hostname', 'msg']);

const briefingLines = (lines: Record<string, unknown>[]) =>
  lines.filter((l) => typeof l.event === 'string' && (l.event as string).startsWith('briefing-'));

const body = (packHash: string) => ({
  scope: spaceScope,
  lang: 'ko' as const,
  packHash,
  regenerate: false,
});

describe('U33 log lines (O1, S5)', () => {
  it('writes the started, joined and done lines with their fields only, paired by key', async () => {
    const setup = briefingSetup();
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await setup.service.generate(body(packHash));
    await settle();
    const lines = briefingLines(setup.log.lines());
    expect(lines.map((l) => [l.event, l.level])).toEqual([
      ['briefing-job-started', 30],
      ['briefing-job-joined', 20],
      ['briefing-job-done', 30],
    ]);
    for (const line of lines) {
      const own = Object.keys(line)
        .filter((k) => !PINO.has(k))
        .sort();
      expect(own).toEqual([...FIELDS[line.event as string]!].sort());
      expect(line.msg).toBe(line.event);
    }
    expect(lines[0]!.key).toMatch(/^[0-9a-f]{8}$/);
    expect(lines[2]!.key).toBe(lines[0]!.key);
    expect(lines[2]).toMatchObject({ result: 'done', code: null, scopeKind: 'space', lang: 'ko' });
  });

  it('never writes record-like text from the label, the output or a thrown error', async () => {
    const leaky = {
      summary: { text: `${SAMPLE_TEXT} ${SAMPLE_EMAIL} 999`, factIds: ['f-1'] },
      verdict: 'watch',
      items: [1, 2, 3].map(() => ({ text: `${SAMPLE_TEXT} 999`, factIds: ['f-1'] })),
      anomalyNotes: [],
      nextDecisions: [],
    };
    const setup = briefingSetup({
      port: testPort([
        { kind: 'output', output: leaky },
        { kind: 'throw' },
        { kind: 'output', output: { leaked: SAMPLE_TEXT } },
      ]),
    });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await settle();
    await setup.service.generate({ ...body(packHash), regenerate: true });
    await settle();
    await setup.service.generate({ ...body(packHash), regenerate: true });
    await settle();
    const text = setup.log.text();
    expect(text.includes(SAMPLE_TEXT)).toBe(false);
    expect(text.includes(SAMPLE_EMAIL)).toBe(false);
    expect(text.includes(spaceScope.key)).toBe(false);
    expect(text.includes('port failed')).toBe(false);
    const done = briefingLines(setup.log.lines()).filter((l) => l.event === 'briefing-job-done');
    expect(done.map((l) => l.code)).toEqual([null, 'service-error', 'invalid-output']);
    expect(done[0]!.dropped).toBe(4);
  });

  it('writes no briefing line for ten GETs around a job and a cached POST (O3)', async () => {
    const setup = briefingSetup();
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    for (let i = 0; i < 3; i += 1) await setup.service.state(spaceScope, 'ko');
    await setup.service.generate(body(packHash));
    for (let i = 0; i < 3; i += 1) await setup.service.state(spaceScope, 'ko');
    await settle();
    const before = briefingLines(setup.log.lines()).length;
    for (let i = 0; i < 3; i += 1) await setup.service.state(spaceScope, 'ko');
    await setup.service.generate(body(packHash));
    expect(briefingLines(setup.log.lines())).toHaveLength(before);
    expect(before).toBe(2);
  });

  // U36 (SD-4): fakeBriefingPolicy is gone - the service writes the warn line when its controls
  // carry the switch, and briefingModeOf gives the simulation for sample data only.
  it('writes one warn line when the fake is switched on, none when off (O4)', async () => {
    const on = memoryLogger('debug');
    await controlledSetup({ fakeFlag: true, log: on });
    expect(on.lines().map((l) => [l.event, l.level])).toEqual([['briefing-fake-enabled', 40]]);
    expect(briefingModeOf({ dataMode: 'demo', fakeFlag: true })).toBe('simulated');
    expect(briefingModeOf({ dataMode: 'real', fakeFlag: true })).toBe('real');
    const off = memoryLogger('debug');
    await controlledSetup({ fakeFlag: false, log: off });
    expect(briefingModeOf({ dataMode: 'demo', fakeFlag: false })).toBe('sample');
    expect(off.lines()).toHaveLength(0);
  });

  it('writes cache lines at their levels and nothing without a logger', () => {
    const log = memoryLogger('debug');
    logBriefing(log.logger, { event: 'briefing-cache-discarded', reason: 'corrupt' });
    logBriefing(log.logger, { event: 'briefing-cache-discarded', reason: 'expired' });
    logBriefing(log.logger, {
      event: 'briefing-cache-write-failed',
      errorName: 'Error',
      errorCode: 'ENOSPC',
    });
    logBriefing(undefined, { event: 'briefing-fake-enabled' });
    expect(log.lines().map((l) => l.level)).toEqual([40, 20, 40]);
    expect(briefingSnapshot().dataMode).toBe('demo');
  });
});
