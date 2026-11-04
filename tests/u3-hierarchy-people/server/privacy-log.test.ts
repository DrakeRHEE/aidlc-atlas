// People data never reaches the log (NFR2.17, NFR6.29, NFR6.32): at ATLAS_LOG_LEVEL=debug,
// after searching by e-mail, failed and stale saves, a save and a people resolution, no log
// line holds a test name, e-mail, cloneId or project key, and request lines carry the route
// template only.
import { afterEach, describe, expect, it } from 'vitest';
import { createLogger } from '../../../src/server/log.ts';
import { call, enc, u3App, type U3App } from '../fixtures/app.ts';
import {
  auditFile,
  intentWithFiles,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../fixtures/snapshot-builder.ts';

const NAME = 'Zelda Privacyperson';
const EMAIL = 'zelda.secret@example.com';
const CLONE = 'cafe1234beef-privacyclone1';
const PROJECT_REMOTE = 'https://github.com/privacy-team/hidden-project';
const PROJECT_KEY = 'github.com/privacy-team/hidden-project';

const apps: U3App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function privateApp() {
  const snapshot = snapshotOf(
    [
      workspace({
        sourceId: 'p',
        remote: PROJECT_REMOTE,
        spaces: [
          spaceRecord('default', [
            intentWithFiles('secret-intent', [auditFile(CLONE, 1, { name: NAME, email: EMAIL })]),
          ]),
        ],
      }),
    ],
    { dataMode: 'real' },
  );
  const app = await u3App({ snapshot, level: 'debug' });
  apps.push(app);
  return app;
}

/** Search, a 400, a 409, a save, an assignment and the people resolution. */
async function exercise(app: U3App['app']) {
  await call(app, 'GET', `/api/v1/search?q=${enc(EMAIL)}`);
  await call(app, 'GET', `/api/v1/people`);
  await call(app, 'GET', `/api/v1/projects/${enc(PROJECT_KEY)}`);
  const person = { personId: 'p-0000000000aa', displayName: NAME, emails: [EMAIL] };
  const bad = await call(app, 'PUT', '/api/v1/people/mapping', {
    mapping: {
      people: [{ ...person, emails: [`${EMAIL}@@broken`] }],
      cloneLinks: [],
      botOverrides: [],
    },
    baseUpdatedAt: null,
  });
  const saved = await call(app, 'PUT', '/api/v1/people/mapping', {
    mapping: {
      people: [person],
      cloneLinks: [{ cloneId: CLONE, personId: person.personId }],
      botOverrides: [],
    },
    baseUpdatedAt: null,
  });
  const stale = await call(app, 'PUT', '/api/v1/people/mapping', {
    mapping: { people: [person], cloneLinks: [], botOverrides: [] },
    baseUpdatedAt: null,
  });
  await call(app, 'PUT', '/api/v1/org-assignments', { projectKey: PROJECT_KEY, orgName: NAME });
  await call(app, 'DELETE', `/api/v1/org-assignments/${enc(PROJECT_KEY)}`);
  await call(app, 'GET', '/api/v1/people');
  return { bad, saved, stale };
}

describe('privacy of the log', () => {
  it('writes no name, e-mail, cloneId or project key into any log line at debug level', async () => {
    const { app, double } = await privateApp();
    const { bad, saved, stale } = await exercise(app);
    expect([bad.status, saved.status, stale.status]).toEqual([400, 200, 409]);
    const text = double.log.text();
    for (const secret of [NAME, EMAIL, CLONE, PROJECT_KEY, 'hidden-project', 'zelda']) {
      expect(text.toLowerCase(), secret).not.toContain(secret.toLowerCase());
    }
    const events = double.log
      .lines()
      .map((l) => l.event)
      .filter(Boolean);
    expect(events).toEqual(
      expect.arrayContaining([
        'people-mapping-saved',
        'org-assignment-saved',
        'org-assignment-removed',
      ]),
    );
  });

  it('logs request lines with the route template only, no query or path values', async () => {
    const { app, double } = await privateApp();
    await exercise(app);
    const requests = double.log.lines().filter((l) => l.msg === 'request');
    expect(requests.length).toBeGreaterThan(5);
    expect(requests.every((l) => !('path' in l) && !('url' in l))).toBe(true);
    expect(new Set(requests.map((l) => l.route))).toEqual(
      new Set([
        '/api/v1/search',
        '/api/v1/people',
        '/api/v1/projects/:projectKey',
        '/api/v1/people/mapping',
        '/api/v1/org-assignments',
        '/api/v1/org-assignments/:projectKey',
      ]),
    );
    const unmatched = await call(app, 'GET', `/api/v1/no-such/${enc(EMAIL)}`);
    expect(unmatched.status).toBe(404);
    expect(
      double.log
        .lines()
        .filter((l) => l.msg === 'request')
        .at(-1),
    ).toMatchObject({ route: '(unmatched)' });
    // Second line of defence: pino also hides these fields when someone logs a record.
    const chunks: string[] = [];
    const logger = createLogger({
      level: 'info',
      format: 'json',
      isTTY: false,
      destination: { write: (c: string) => chunks.push(c) },
    });
    logger.info(
      { person: { email: EMAIL, emails: [EMAIL], displayName: NAME, cloneId: CLONE } },
      'x',
    );
    expect(chunks.join('')).not.toContain('zelda');
  });

  it('answers 400 without repeating the bad value (NFR2.17)', async () => {
    const { app } = await privateApp();
    const { bad } = await exercise(app);
    expect(bad.body.error).toMatchObject({
      code: 'INVALID_INPUT',
      message: '요청 값이 올바르지 않습니다.',
      details: { fields: [{ field: 'people[0].emails[0]', reason: 'format' }] },
    });
    expect(bad.text.toLowerCase()).not.toContain('zelda');
  });
});
