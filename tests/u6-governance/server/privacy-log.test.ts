// U6 leaves no catalog content, settings value, name or clone id in the log, even at debug
// level (NFR2.36); the answers do carry them, so the check is not vacuous.
import { afterEach, describe, expect, it } from 'vitest';
import {
  governanceSnapshot,
  harness,
  intent,
  spaceRecord,
} from '../fixtures/governance-builder.ts';
import { call, enc, u6App, type U6App } from '../fixtures/u6-setup.ts';

const apps: U6App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

describe('U6 log privacy (NFR2.36)', () => {
  it('writes no catalog content, plugin key, name or clone id at debug level', async () => {
    const CLONE = 'cafe1234beef-privacyclone6';
    const snapshot = governanceSnapshot([
      {
        name: 'zebra-confidential',
        harnesses: [harness('.claude', { enabledPlugins: ['hidden-plugin@corp-market'] })],
        spaces: [
          spaceRecord('secret-team', [
            intent('covert-launch', {
              auditFiles: [
                {
                  file: `aidlc/spaces/secret-team/intents/261001-covert-launch/audit/${CLONE}.md`,
                  cloneId: CLONE,
                  firstCommitAuthor: { name: 'Kim Minji', email: 'kim@example.com' },
                },
              ],
            }),
          ]),
        ],
      },
    ]);
    const server = await u6App(snapshot, { level: 'debug' });
    apps.push(server);
    const project = 'github.com/demo-sample/zebra-confidential';
    const created = await call(server.app, 'POST', '/api/v1/catalog', {
      payload: {
        entry: {
          name: 'hidden-plugin',
          tool: 'Classified Tool',
          harnessAvailability: { claude: true },
          description: 'internal rollout notes',
          docLink: 'https://docs.example.com/private-runbook',
        },
        baseUpdatedAt: null,
      },
    });
    const answers = [
      created,
      await call(server.app, 'GET', '/api/v1/catalog'),
      await call(server.app, 'GET', '/api/v1/plugin-status'),
      await call(server.app, 'GET', `/api/v1/projects/${enc(project)}/versions`),
      await call(
        server.app,
        'GET',
        `/api/v1/intents/${enc(`${project}/secret-team/261001-covert-launch`)}/version`,
      ),
      await call(server.app, 'GET', `/api/v1/documents?spaceKey=${enc(`${project}/secret-team`)}`),
      await call(server.app, 'POST', '/api/v1/catalog', {
        payload: { entry: { name: 'hidden-plugin', tool: 'dup' }, baseUpdatedAt: 'x' },
      }),
    ];
    expect(answers.map((a) => a.status)).toEqual([201, 200, 200, 200, 200, 200, 400]);
    expect(answers[1]!.text).toContain('Classified Tool');
    const status = await call(
      server.app,
      'GET',
      `/api/v1/plugin-status/cell?projectKey=${enc(project)}&catalogId=${
        (created.body.data as { catalogId: string }).catalogId
      }`,
    );
    expect(status.text).toContain('hidden-plugin@corp-market');
    const log = server.double.log.text();
    expect(log).toContain('catalog-saved');
    expect(log).toContain('plugin-status-built');
    for (const secret of [
      'hidden-plugin',
      'Classified Tool',
      'internal rollout notes',
      'private-runbook',
      'zebra-confidential',
      'secret-team',
      'covert-launch',
      CLONE,
      'Kim Minji',
      'kim@example.com',
    ]) {
      expect(log, secret).not.toContain(secret);
    }
    const routes = server.double.log
      .lines()
      .filter((l) => l.msg === 'request')
      .map((l) => l.route);
    expect(routes).toContain('/api/v1/projects/:projectKey/versions');
  });
});
