// Cost requests leave no clone id, intent or team name, key or amount in the log, even at
// debug level (NFR2.31); the answers do carry them, so the check is not vacuous.
import { afterEach, describe, expect, it } from 'vitest';
import { call, enc } from '../../u3-hierarchy-people/fixtures/app.ts';
import { costWorld, readFixture } from '../fixtures/cost-builder.ts';
import { u5App, type U5App } from '../fixtures/u5-setup.ts';

const CLONE = 'cafe5678beef-privacyclone5';
const apps: U5App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

describe('U5 log privacy (NFR2.31)', () => {
  it('writes no clone id, name, key or amount at debug level', async () => {
    const world = await costWorld([
      {
        name: 'zebra-confidential',
        spaces: {
          'secret-team': [
            {
              dirName: '261005-hidden-ledger',
              audit: { [CLONE]: readFixture('rounding-4-76.md') },
            },
          ],
        },
      },
    ]);
    const server = await u5App(world.snapshot, { level: 'debug' });
    apps.push(server);
    const key = 'github.com/demo-sample/zebra-confidential/secret-team/261005-hidden-ledger';
    const answers = [
      await call(server.app, 'GET', '/api/v1/cost/summary?level=org'),
      await call(server.app, 'GET', `/api/v1/cost/summary?level=intent&key=${enc(key)}`),
      await call(server.app, 'GET', `/api/v1/cost/intents?keys=${enc(key)}`),
      await call(server.app, 'GET', `/api/v1/cost/summary?level=space&key=${enc(`${key}-x`)}`),
      await call(server.app, 'GET', '/api/v1/cost/summary?level=org&from=2026-02-30'),
    ];
    expect(answers.map((a) => a.status)).toEqual([200, 200, 200, 404, 400]);
    expect(answers[1]!.text).toContain('hidden-ledger');
    expect(answers[0]!.text).toContain('4.76');
    const log = server.double.log.text();
    expect(log).toContain('cost-built');
    for (const secret of [
      CLONE,
      'hidden-ledger',
      'zebra-confidential',
      'secret-team',
      '4.76',
      '2026-02-30',
    ]) {
      expect(log, secret).not.toContain(secret);
    }
    const routes = server.double.log
      .lines()
      .filter((l) => l.msg === 'request')
      .map((l) => l.route);
    expect(routes).toContain('/api/v1/cost/summary');
    expect(routes).toContain('/api/v1/cost/intents');
  });
});
