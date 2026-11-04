// Decision text and people never reach the log (NFR2.27, NFR6.38): at debug level, after a
// search, an output open and the intent detail, no log line holds a test question or answer,
// a name, an e-mail, a cloneId or an output path; U4's own lines carry counts and time only.
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import { call, enc } from '../../u3-hierarchy-people/fixtures/app.ts';
import {
  auditFile,
  buildWorkspace,
  makeTmpDir,
  removeDir,
} from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { u4App, type U4App } from '../fixtures/u4-setup.ts';

const NAME = 'Zelda Privacyperson';
const EMAIL = 'zelda.secret@example.com';
const CLONE = 'cafe1234beef-privacyclone4';
const QUESTION = 'Should the hidden ledger be exported?';
const ANSWER = 'Only the quarterly confidential totals';
const DOC_NAME = 'secret-plan-document.md';

let tmp: string;
const apps: U4App[] = [];
beforeEach(() => {
  tmp = makeTmpDir('atlas-u4-privacy-');
});
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
  removeDir(tmp);
});

async function exercise() {
  const audit = auditFile([
    { event: 'STAGE_STARTED', stage: 'intent-capture', timestamp: '2026-05-01T00:00:00Z' },
    {
      event: 'DECISION_RECORDED',
      stage: 'intent-capture',
      timestamp: '2026-05-01T00:01:00Z',
      fields: { Decision: QUESTION, Options: 'Yes,No' },
    },
    {
      event: 'QUESTION_REPLIED',
      stage: null,
      timestamp: '2026-05-01T00:30:00Z',
      fields: { Question: QUESTION, Reply: ANSWER },
    },
    {
      event: 'GATE_REJECTED',
      stage: 'intent-capture',
      timestamp: '2026-05-01T01:00:00Z',
      fields: { Feedback: ANSWER },
    },
  ]);
  const root = buildWorkspace(tmp, 'ws', [
    {
      slug: 'secret-intent',
      dirName: '260501-secret-intent',
      audit: { [CLONE]: audit },
      extraFiles: { [`ideation/intent-capture/${DOC_NAME}`]: '# plan\n' },
    },
  ]);
  const { snapshot } = await loadSnapshot(
    [{ sourceId: 'local-privacy', kind: 'local', location: root }],
    { dataMode: 'real', snapshotId: 'privacy-1', claudeHome: join(tmp, 'claude') },
  );
  const server = await u4App(snapshot, { level: 'debug' });
  apps.push(server);
  const person = { personId: 'p-0000000000ab', displayName: NAME, emails: [EMAIL] };
  await call(server.app, 'PUT', '/api/v1/people/mapping', {
    mapping: {
      people: [person],
      cloneLinks: [{ cloneId: CLONE, personId: person.personId }],
      botOverrides: [],
    },
    baseUpdatedAt: null,
  });
  const key = enc(snapshot.intents[0]!.intentKey);
  const doc = `aidlc/spaces/default/intents/260501-secret-intent/ideation/intent-capture/${DOC_NAME}`;
  const answers = [
    await call(server.app, 'GET', `/api/v1/intents/${key}/stages`),
    await call(server.app, 'GET', `/api/v1/intents/${key}/events`),
    await call(server.app, 'GET', `/api/v1/intents/${key}/outputs`),
    await call(server.app, 'GET', `/api/v1/intents/${key}/outputs/content?path=${enc(doc)}`),
    await call(
      server.app,
      'GET',
      `/api/v1/intents/${key}/outputs/content?path=${enc(`${doc}.missing`)}`,
    ),
    await call(server.app, 'GET', `/api/v1/decisions/search?q=${enc('hidden ledger')}`),
    await call(server.app, 'GET', `/api/v1/decisions/search?q=${enc(NAME)}&from=2026-02-31`),
    await call(server.app, 'GET', '/api/v1/decisions/recent'),
    await call(server.app, 'GET', '/api/v1/decisions/totals'),
  ];
  return { server, answers };
}

describe('U4 log privacy (NFR2.27)', () => {
  it('writes no question, answer, name, e-mail, cloneId or output path at debug level', async () => {
    const { server, answers } = await exercise();
    expect(answers.map((a) => a.status)).toEqual([200, 200, 200, 200, 404, 200, 400, 200, 200]);
    // The answers do carry the data (so the test is not vacuous).
    expect(answers[1]!.text).toContain(NAME);
    expect(answers[5]!.text).toContain(QUESTION);
    const log = server.double.log.text();
    for (const secret of [
      QUESTION,
      ANSWER,
      'hidden ledger',
      NAME,
      EMAIL,
      CLONE,
      DOC_NAME,
      'secret-intent',
    ]) {
      expect(log, secret).not.toContain(secret);
    }
  });

  it('logs request lines with route templates and timeline lines with counts and time only (NFR6.38)', async () => {
    const { server } = await exercise();
    const lines = server.double.log.lines();
    const routes = lines.filter((l) => l.msg === 'request').map((l) => l.route);
    expect(routes).toContain('/api/v1/intents/:intentKey/outputs/content');
    expect(routes).toContain('/api/v1/decisions/search');
    const built = lines.filter((l) => l.event === 'timeline-built' || l.event === 'timeline-slow');
    expect(built.length).toBeGreaterThan(0);
    for (const line of built) {
      const { level: _l, time: _t, pid: _p, hostname: _h, msg: _m, ...rest } = line;
      expect(Object.keys(rest).sort()).toEqual([
        'entries',
        'event',
        'events',
        'failedEntries',
        'ms',
      ]);
    }
  });
});
