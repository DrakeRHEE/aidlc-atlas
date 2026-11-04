// U7 demo guide file (BR55.1, NFR6.58, NFR2.40): demo/demo-guide.json is read loosely. A missing
// or broken file means the automatic choice; a key that is not a string, or longer than 4,096
// characters, becomes null. The warn line carries a reason code, never a key.
import { afterEach, describe, expect, it } from 'vitest';
import { loadDemoGuide, parseDemoGuide } from '../../../src/server/u7-demo/featured.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  makeTmpDir,
  removeDir,
  writeFiles,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';
import { ORDERS_PROJECT, CHECKOUT_INTENT, sampleSnapshot, u7Setup } from '../fixtures/u7-setup.ts';

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) removeDir(d);
});

/** An app root whose demo/demo-guide.json holds `text` (undefined = no file). */
function rootWith(text?: string): string {
  const root = makeTmpDir('atlas-u7-guide-');
  dirs.push(root);
  if (text !== undefined) writeFiles(root, { 'demo/demo-guide.json': text });
  return root;
}

const guide = (fields: Record<string, unknown>): string =>
  JSON.stringify({ schemaVersion: 1, ...fields });

describe('U7 demo guide file', () => {
  it('reads the repository file: the orders project and its checkout-redesign intent', async () => {
    const log = memoryLogger('debug');
    expect(await loadDemoGuide(APP_ROOT, log.logger)).toEqual({
      projectKey: ORDERS_PROJECT,
      intentKey: CHECKOUT_INTENT,
    });
    expect(log.messages()).not.toContain('demo-guide-unreadable');
  });

  it('chooses automatically when the file is missing, with one warn line (reason missing)', async () => {
    const log = memoryLogger('debug');
    expect(await loadDemoGuide(rootWith(), log.logger)).toBeNull();
    expect(log.lines().filter((l) => l.msg === 'demo-guide-unreadable')).toEqual([
      expect.objectContaining({ level: 40, reason: 'missing' }),
    ]);
    // Sample mode without a guide falls back to the automatic choice.
    const setup = u7Setup(await sampleSnapshot(), { guide: null });
    const { targets } = await setup.demo.featured();
    expect(targets.basis).toBe('auto');
    expect(targets.featuredIntentKey).not.toBeNull();
    expect(setup.doors.decisions.calls).toBe(1);
  });

  it('chooses automatically for broken JSON or a wrong shape (reason codes only)', async () => {
    const log = memoryLogger('debug');
    expect(await loadDemoGuide(rootWith('{ "schemaVersion": 1, '), log.logger)).toBeNull();
    expect(await loadDemoGuide(rootWith('[1, 2]'), log.logger)).toBeNull();
    expect(await loadDemoGuide(rootWith(guide({ schemaVersion: 2 })), log.logger)).toBeNull();
    expect(log.lines().map((l) => l.reason)).toEqual(['broken-json', 'bad-shape', 'bad-shape']);
  });

  it('makes a key that is not a string null and warns without the value', async () => {
    const log = memoryLogger('debug');
    const keys = await loadDemoGuide(
      rootWith(guide({ featuredProjectKey: 42, featuredIntentKey: 'secret-intent/key' })),
      log.logger,
    );
    expect(keys).toEqual({ projectKey: null, intentKey: 'secret-intent/key' });
    expect(log.lines()).toEqual([
      expect.objectContaining({ msg: 'demo-guide-unreadable', reason: 'invalid-key', keys: 1 }),
    ]);
    expect(log.text()).not.toContain('secret-intent');
  });

  it('accepts a 4,096-character key and makes a 4,097-character one null (NFR2.40)', () => {
    const ok = parseDemoGuide(
      guide({ featuredProjectKey: 'p'.repeat(4096), featuredIntentKey: '' }),
    );
    expect(ok).toEqual({
      ok: true,
      keys: { projectKey: 'p'.repeat(4096), intentKey: null },
      invalidKeys: 1,
    });
    const long = parseDemoGuide(
      guide({ featuredProjectKey: 'p'.repeat(4097), featuredIntentKey: 'i'.repeat(4097) }),
    );
    expect(long).toEqual({ ok: true, keys: { projectKey: null, intentKey: null }, invalidKeys: 2 });
  });
});
