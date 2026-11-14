// U31 log lines (observability-design.md O1, O2, O4; NFR6.320-NFR6.322, security-design.md S8,
// S9): every line this unit writes carries exactly the fields of the LOG_EVENTS table and no
// record text or path; one read of a source with 1,000 audit files writes at most five lines;
// and every error line keeps the name, code and kind only.
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { SourceInput, SourceReadResult } from '../../../src/server/record-reader/index.ts';
import { errorLine, LOG_EVENTS } from '../../../src/server/reread/log-events.ts';
import { RereadManager } from '../../../src/server/reread/manager.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  auditFile,
  buildWorkspace,
  makeTmpDir,
  removeDir,
} from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { demoResults, managerWorld, resultFor, turns } from './helpers/manager-world.ts';

const SAMPLE = 'SAMPLE-RECORD-TEXT-7f3a';
const BASE_KEYS = new Set(['level', 'time', 'msg', 'event']);
let orders: SourceReadResult;
let tmp: string;

beforeAll(async () => {
  ({ orders } = await demoResults());
});
beforeEach(() => {
  tmp = realpathSync(makeTmpDir());
});
afterEach(() => removeDir(tmp));

/** The U31 lines of a log, each with its fields outside the base keys. */
function ownLines(log: MemoryLog): Array<{ event: string; fields: string[] }> {
  return log
    .lines()
    .filter((l) => typeof l.event === 'string' && Object.hasOwn(LOG_EVENTS, l.event))
    .map((l) => ({
      event: l.event as string,
      fields: Object.keys(l)
        .filter((k) => !BASE_KEYS.has(k))
        .sort(),
    }));
}

describe('U31 log lines (O1, O2, O4)', () => {
  it('writes only the fields of the table, with no record text or path (O1)', async () => {
    const source: SourceInput = {
      sourceId: 'demo:sample',
      kind: 'demo-fixture',
      location: `/x/${SAMPLE}`,
    };
    const world = managerWorld({ demo: [source, { ...source, sourceId: 'demo:slow' }] });
    world.manager.request('startup');
    await turns();
    world.latest('demo:sample').finish(resultFor(source, orders), {
      largeFiles: [{ relPath: `aidlc/${SAMPLE}.md`, size: 67_108_865 }],
    });
    world.time.advance(9_000);
    world.latest('demo:slow').tick();
    world.time.advance(1_000);
    await world.manager.idle();
    world.starts[0]!.handles[1]!.explode(new Error(`${SAMPLE} broke`));
    await world.manager.settled();
    world.manager.request('button');
    await turns();
    world.time.advance(10_000);
    await world.manager.idle();
    const lines = ownLines(world.log);
    const events = new Set(lines.map((l) => l.event));
    for (const name of ['reread-on-time', 'large-file-skipped', 'reread-error', 'source-stalled']) {
      expect(events, name).toContain(name);
    }
    for (const line of lines) {
      expect(line.fields, line.event).toEqual(
        [...LOG_EVENTS[line.event as keyof typeof LOG_EVENTS]].sort(),
      );
    }
    expect(world.log.text()).not.toContain(SAMPLE);
    world.manager.close();
  });

  it('writes at most five lines for one read of a source with 1,000 audit files (O2)', async () => {
    const audit: Record<string, string> = {};
    for (let i = 0; i < 1_000; i += 1) {
      audit[`clone-${String(i).padStart(4, '0')}`] = auditFile([{ event: 'STAGE_STARTED' }]);
    }
    const root = buildWorkspace(tmp, 'ws', [{ slug: 'big', dirName: '261001-big', audit }]);
    const log = memoryLogger();
    const manager = new RereadManager({
      settings: {
        getSettings: () => ({
          language: 'ko',
          theme: 'light',
          dataMode: 'demo',
          autoIntervalMinutes: 5,
        }),
        listSources: () => [],
      },
      demoSources: async () => [{ sourceId: 'demo:big', kind: 'demo-fixture', location: root }],
      git: {
        sync: async () => {
          throw new Error('no network');
        },
        cloneDir: () => join(tmp, 'repos'),
        isUsable: async () => false,
        abort: () => undefined,
        removeClone: async () => undefined,
      },
      logger: log.logger,
      readOptions: { claudeHome: join(tmp, 'no-claude') },
    });
    manager.request('startup');
    await manager.idle();
    await manager.settled();
    expect(manager.get().intents[0]?.label).toBe('big');
    expect(log.lines().length).toBeGreaterThan(0);
    expect(log.lines().length).toBeLessThanOrEqual(5);
    manager.close();
  });

  it('keeps the name, code and kind only on every error line (O4)', () => {
    const value = Object.assign(new TypeError(`${SAMPLE} at /secret/path`), { code: 'ERR_X' });
    for (const event of [
      'reread-error',
      'unhandled-rejection',
      'uncaught-exception',
      'server-start-failed',
    ] as const) {
      expect(errorLine(event, value)).toEqual({
        event,
        name: 'TypeError',
        code: 'ERR_X',
        kind: 'error',
      });
    }
    expect(errorLine('unhandled-rejection', SAMPLE)).toEqual({
      event: 'unhandled-rejection',
      name: null,
      code: null,
      kind: 'string',
    });
    expect(JSON.stringify(errorLine('reread-error', { message: SAMPLE }))).not.toContain(SAMPLE);
  });
});
