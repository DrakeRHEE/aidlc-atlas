// Memory and size limits (NFR1.31, NFR1.32). Runs in the `memory` project (forks,
// --expose-gc) so global.gc() exists; heap use is measured after forced collections and the
// smallest of three measurements is judged.
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { MAX_MAPPING_BYTES } from '../../../../src/shared/contracts/index.ts';
import { buildDirectory } from '../../../../src/server/u3-hierarchy-people/directory/build.ts';
import { MappingStore } from '../../../../src/server/u3-hierarchy-people/people/mapping-store.ts';
import { resolvePeople } from '../../../../src/server/u3-hierarchy-people/people/resolve.ts';
import { APP_ROOT } from '../../../u1-walking-skeleton/server/helpers/demo.ts';
import { openSettingsDouble, type SettingsDouble } from '../../fixtures/settings-double.ts';
import { synthDirectory } from '../../fixtures/synth-directory.ts';

const MB = 1024 * 1024;
const gc = (): void => {
  const collect = (globalThis as { gc?: () => void }).gc;
  if (!collect) throw new Error('run with --expose-gc (the memory test project)');
  collect();
  collect();
};

const doubles: SettingsDouble[] = [];
afterEach(() => {
  for (const d of doubles.splice(0)) d.cleanup();
});

describe('U3 memory', () => {
  it('adds at most 50 MB of index memory at the design-limit scale (NFR1.31)', () => {
    const synth = synthDirectory();
    const growth: number[] = [];
    let keep: unknown[] = [];
    for (let round = 0; round < 3; round += 1) {
      keep = [];
      gc();
      const before = process.memoryUsage().heapUsed;
      keep.push(buildDirectory(synth.snapshot, []), resolvePeople(synth.snapshot, synth.mapping));
      gc();
      growth.push(process.memoryUsage().heapUsed - before);
    }
    expect(keep).toHaveLength(2);
    expect(Math.min(...growth) / MB).toBeLessThan(50);
  });

  it('saves and reads a mapping table of 500 people, 2,000 links and 200 overrides within 2 MB (NFR1.32)', async () => {
    const double = await openSettingsDouble();
    doubles.push(double);
    const store = new MappingStore({
      settings: double.settings,
      logger: double.log.logger,
      appRoot: APP_ROOT,
    });
    const hex = (n: number) => n.toString(16).padStart(12, '0');
    const people = Array.from({ length: 500 }, (_, n) => ({
      personId: `p-${hex(n)}`,
      displayName: `Synth Person With A Longer Name ${n}`,
      emails: [`person-${n}@example.com`, `person-${n}.alt@example.com`],
    }));
    const cloneLinks = Array.from({ length: 2000 }, (_, n) => ({
      cloneId: `${hex(n)}-${hex(n * 7)}`,
      personId: `p-${hex(n % 500)}`,
    }));
    const botOverrides = Array.from({ length: 200 }, (_, n) => ({
      email: `bot-${n}@example.com`,
      isBot: n % 2 === 0,
    }));
    const body = JSON.stringify({
      mapping: { people, cloneLinks, botOverrides },
      baseUpdatedAt: null,
    });
    expect(Buffer.byteLength(body)).toBeLessThan(MAX_MAPPING_BYTES);
    await store.save('real', { people, cloneLinks, botOverrides }, null);
    expect(statSync(join(double.dataDir, 'people-mapping.json')).size).toBeLessThan(
      MAX_MAPPING_BYTES,
    );
    const reopened = new MappingStore({
      settings: double.settings,
      logger: double.log.logger,
      appRoot: APP_ROOT,
    });
    await reopened.ensure('real');
    expect(reopened.peek('real')?.mapping.cloneLinks).toHaveLength(2000);
  });
});
