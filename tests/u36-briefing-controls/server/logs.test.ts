// U36 log lines (observability-design.md OD-1; security-design.md SD-5; NFR2.365, NFR2.369): each
// of the eight new lines carries exactly its listed fields at its level, and made-up record-like
// text put into the scope label, the profile name, an injected error's message and name, a broken
// ledger file, a broken sample file and a failing settings write reaches no line - error paths
// keep the error name and code only, the joined POST's job-done line too. Every value is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { afterEach, describe, expect, it } from 'vitest';
import { BRIEFING_U36_LOG_FIELDS } from '../../../src/server/u11-briefing/briefing/service.ts';
import { USAGE_SECTION } from '../../../src/server/u11-briefing/briefing/usage-ledger.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { settle, spaceScope } from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { consentOf, controlledSetup, memorySections } from '../fixtures/controls-setup.ts';
import { putSettings, settingsApp, type SettingsApp } from '../fixtures/settings-app.ts';

const SAMPLE = 'SAMPLE-RECORD-TEXT-u36q';
const PINO = new Set(['level', 'time', 'pid', 'hostname', 'msg']);
const LEVELS: Record<string, number> = {
  'briefing-blocked': 30,
  'briefing-preview': 20,
  'briefing-consent-recorded': 30,
  'briefing-usage-write-failed': 50,
  'briefing-usage-reset': 40,
  'briefing-usage-clock': 40,
  'briefing-send-aborted': 30,
  'briefing-samples-unreadable': 40,
};
const leaky = () =>
  Object.assign(new Error(`${SAMPLE} disk said no`), { name: `Bad ${SAMPLE}`, code: 'EIO' });

const apps: SettingsApp[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.close();
});

const own = (line: Record<string, unknown>) => Object.keys(line).filter((k) => !PINO.has(k));

describe('U36 new log lines (OD-1)', () => {
  it('writes the eight lines with their fields only and never the sample text', async () => {
    const log = memoryLogger('debug');
    const far = new Date(Date.parse('2026-11-04T10:30:00.000Z') + 400 * 24 * 3_600_000);
    const sections = memorySections({
      [USAGE_SECTION]: { schemaVersion: 1, sentAt: [far.toISOString()] },
    });
    const s = await controlledSetup({
      log,
      sections,
      settings: { profileName: `atlas-${SAMPLE.slice(-4)}` },
      samples: `{${SAMPLE}`,
    });
    s.ledger.usage(s.clock.now(), 20);
    await s.service.preview(spaceScope, 'ko');
    const hash = (await s.service.state(spaceScope, 'ko')).data.packHash;
    s.setControls({ consent: null });
    await s.service.generate({ scope: spaceScope, lang: 'ko', packHash: hash, regenerate: false });
    s.setControls({ consent: consentOf(s.settings()), periodLimit: 200 });
    let release: () => void = () => undefined;
    sections.gate(USAGE_SECTION).hold = new Promise((r) => (release = r));
    await s.service.generate({ scope: spaceScope, lang: 'ko', packHash: hash, regenerate: false });
    s.setControls({ enabled: false });
    sections.gate(USAGE_SECTION).hold = null;
    release();
    await settle(10);
    s.setControls({ enabled: true });
    sections.gate(USAGE_SECTION).fail = leaky();
    await s.service.generate({ scope: spaceScope, lang: 'en', packHash: hash, regenerate: false });
    await settle(10);
    const sample = await controlledSetup({ fakeFlag: false, log, samples: `{${SAMPLE}` });
    await sample.service.state(spaceScope, 'ko');
    const broken = memorySections({ [USAGE_SECTION]: { schemaVersion: 1, sentAt: [SAMPLE] } });
    await controlledSetup({ log, sections: broken });
    const a = await settingsApp();
    apps.push(a);
    await putSettings(a.app, { profileName: 'atlas-test' });
    await putSettings(a.app, {
      enabled: true,
      consentAccepted: true,
      consentFor: {
        profileName: 'atlas-test',
        region: 'us-east-1',
        modelId: 'global.anthropic.claude-opus-5-5',
        packSchemaVersion: 3,
      },
    });
    const lines = [...log.lines(), ...a.log.lines()].filter(
      (l) => typeof l.event === 'string' && Object.hasOwn(BRIEFING_U36_LOG_FIELDS, l.event),
    );
    const seen = new Set(lines.map((l) => l.event as string));
    expect([...seen].sort()).toEqual(Object.keys(BRIEFING_U36_LOG_FIELDS).sort());
    for (const line of lines) {
      const event = line.event as keyof typeof BRIEFING_U36_LOG_FIELDS;
      expect([event, own(line)]).toEqual([event, [...BRIEFING_U36_LOG_FIELDS[event]]]);
      expect([event, line.level]).toEqual([event, LEVELS[event]]);
    }
    expect(log.text()).not.toContain(SAMPLE);
    expect(log.text()).not.toContain(SAMPLE.slice(-4));
    expect(log.text()).not.toContain(spaceScope.key);
  });

  it('keeps error names and codes only on the error paths, the joined job-done line too', async () => {
    const log = memoryLogger('debug');
    const s = await controlledSetup({ log });
    let release: () => void = () => undefined;
    s.sections.gate(USAGE_SECTION).hold = new Promise((r) => (release = r));
    s.sections.gate(USAGE_SECTION).fail = leaky();
    const hash = (await s.service.state(spaceScope, 'ko')).data.packHash;
    await s.service.generate({ scope: spaceScope, lang: 'ko', packHash: hash, regenerate: false });
    await s.service.generate({ scope: spaceScope, lang: 'ko', packHash: hash, regenerate: false });
    release();
    await settle(10);
    const failed = log.lines().find((l) => l.event === 'briefing-usage-write-failed')!;
    expect([failed.errorName, failed.code]).toEqual([null, 'EIO']);
    const done = log.lines().filter((l) => l.event === 'briefing-job-done');
    expect(done.map((l) => [l.result, l.code])).toEqual([['failed', 'service-error']]);
    expect(log.text()).not.toContain(SAMPLE);
    const a = await settingsApp();
    apps.push(a);
    a.failSection('briefing');
    const res = await putSettings(a.app, { profileName: `atlas-${SAMPLE.slice(-4)}` });
    expect(res.statusCode).toBe(500);
    expect(a.log.text()).not.toContain(SAMPLE.slice(-4));
    expect(a.log.text()).not.toContain('write failed atlas-test default');
  });
});
