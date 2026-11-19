import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 log lines of org calls (BR449.1 (8); observability-design.md NFR2.449, NFR2.447): the org
// scope writes no new line - its preview, blocked, job started, joined and done lines carry
// exactly their earlier field lists with scopeKind 'org' - and a made-up record-like text put
// into every intent and space label of the snapshot (so into the org pack's labels) reaches no
// line, nor does any label, key or pack text. Made-up values.
import { describe, expect, it } from 'vitest';
import { BRIEFING_U36_LOG_FIELDS } from '../../../src/server/u11-briefing/briefing/service.ts';
import { settle } from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { SAMPLE_TEXT } from '../../u33-briefing-thread/fixtures/packs.ts';
import { ORG_SCOPE, orgControlled } from '../fixtures/org-setup.ts';

const PINO = new Set(['level', 'time', 'pid', 'hostname', 'msg']);
const own = (line: Record<string, unknown>) => Object.keys(line).filter((k) => !PINO.has(k));

/** The U33 / U35 lines' field lists (service.ts BriefingLog), in their order. */
const U33_FIELDS: Record<string, readonly string[]> = {
  'briefing-job-started': ['event', 'scopeKind', 'lang', 'facts', 'key'],
  'briefing-job-joined': ['event', 'scopeKind', 'lang'],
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
};
const FIELDS: Record<string, readonly string[]> = { ...U33_FIELDS, ...BRIEFING_U36_LOG_FIELDS };

async function run() {
  const s = await orgControlled();
  const snapshot = s.store.get();
  s.store.set(
    Object.freeze({
      ...snapshot,
      intents: snapshot.intents.map((i) => ({ ...i, label: `${i.label} ${SAMPLE_TEXT}` })),
      spaces: snapshot.spaces.map((sp) => ({ ...sp, name: `${sp.name} ${SAMPLE_TEXT}` })),
    }),
  );
  await s.service.preview(ORG_SCOPE, 'ko');
  const { packHash } = (await s.service.state(ORG_SCOPE, 'ko')).data;
  const body = { scope: ORG_SCOPE, lang: 'ko' as const, packHash, regenerate: false };
  await Promise.all([s.service.generate(body), s.service.generate(body)]);
  await settle(10);
  return s;
}

describe('U44 org log lines (NFR2.449)', () => {
  it('writes only the earlier lines, each with its own field list and scopeKind org', async () => {
    const s = await run();
    // The start-up line of the test-only switch is the service's, not an org call's.
    const lines = s.log
      .lines()
      .filter(
        (l) => String(l.event).startsWith('briefing-') && l.event !== 'briefing-fake-enabled',
      );
    const events = new Set(lines.map((l) => String(l.event)));
    expect([...events].sort()).toEqual([
      'briefing-job-done',
      'briefing-job-joined',
      'briefing-job-started',
      'briefing-preview',
    ]);
    for (const line of lines) {
      expect([line.event, own(line)]).toEqual([line.event, FIELDS[String(line.event)]]);
      expect(line.scopeKind).toBe('org');
    }
  });

  it('keeps the record-like text, the labels and the pack out of every line', async () => {
    const s = await run();
    const text = JSON.stringify(s.log.lines());
    expect(s.port.calls[0]!.pack.facts.some((f) => f.subject.label.includes('SAMPLE'))).toBe(true);
    expect([
      text.includes(SAMPLE_TEXT),
      text.includes('organization'),
      text.includes('f-1'),
    ]).toEqual([false, false, false]);
  });
});
