// U31 read cache format (BR315.4, security-design.md SC-4, S3, S10): the demo records' results,
// audit cursors and Git cache survive encode -> decode unchanged; another version, truncated
// JSON, a wrong type, an out-of-range cursor, a forbidden key, another source or path each give
// their reason; unknown fields never reach the result; the 64 MiB rule counts UTF-8 bytes.
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  readSources,
  type AuditCursor,
  type GitHistoryCache,
  type SourceReadResult,
} from '../../../src/server/record-reader/index.ts';
import {
  CACHE_VERSION,
  decodeCache,
  encodeCache,
  isTooLarge,
  MAX_CACHE_BYTES,
  type CacheContent,
} from '../../../src/server/reread/cache-codec.ts';
import { APP_ROOT, DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const ORDERS = 'demo:orders';
const location = join(DEMO_ROOT, 'orders');
const expected = { sourceId: ORDERS, location, realPath: location };
let content: CacheContent;
let pluginResult: SourceReadResult;

beforeAll(async () => {
  const outcome = await readSources(
    [
      { sourceId: ORDERS, kind: 'demo-fixture', location },
      {
        sourceId: 'demo:plugins',
        kind: 'demo-plugin-folder',
        location: join(APP_ROOT, 'demo', 'plugins'),
      },
    ],
    { claudeHome: join(DEMO_ROOT, 'no-claude') },
  );
  const cursors = new Map<string, AuditCursor>();
  for (const [id, c] of outcome.state?.cursors ?? []) {
    if (id.startsWith(`${ORDERS}:`) && (c as { kind?: string }).kind === 'audit') {
      cursors.set(id, c as AuditCursor);
    }
  }
  content = {
    sourceId: ORDERS,
    location,
    realPath: location,
    savedAt: '2026-11-14T09:00:00.000Z',
    lastGood: { at: '2026-11-14T08:59:59.000Z', result: outcome.results[0]! },
    cursors,
    git: outcome.state?.git.get(ORDERS) as GitHistoryCache | undefined,
  };
  pluginResult = outcome.results[1]!;
});

// The edits below reach deep into made-up JSON on purpose (wrong types, extra fields).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

/** The encoded JSON of the content, changed by `edit` (a deep copy is edited). */
function edited(edit: (raw: Raw) => void): string {
  const raw = JSON.parse(encodeCache(content)) as Raw;
  edit(raw);
  return JSON.stringify(raw);
}

describe('U31 cache codec (BR315.4)', () => {
  it('gives back the same result, audit cursors and Git cache after a round trip', () => {
    expect(content.cursors.size).toBeGreaterThan(0);
    const decoded = decodeCache(encodeCache(content), expected);
    if (!decoded.ok) throw new Error(`expected ok, got ${decoded.reason}`);
    expect(decoded.value).toEqual(content);
    expect(decoded.value.cursors).toBeInstanceOf(Map);
  });

  it('round-trips a plugin folder result and an empty cache (no data, no Git cache)', () => {
    const plugin: CacheContent = {
      ...content,
      sourceId: 'demo:plugins',
      lastGood: { at: content.savedAt, result: pluginResult },
      cursors: new Map(),
      git: undefined,
    };
    const exp = { ...expected, sourceId: 'demo:plugins' };
    expect(decodeCache(encodeCache(plugin), exp)).toEqual({ ok: true, value: plugin });
    const empty: CacheContent = { ...content, lastGood: null, cursors: new Map(), git: undefined };
    expect(decodeCache(encodeCache(empty), expected)).toEqual({ ok: true, value: empty });
  });

  it('drops another version and truncated or non-object JSON', () => {
    const other = edited((raw) => {
      raw.version = CACHE_VERSION + 1;
    });
    expect(decodeCache(other, expected)).toEqual({ ok: false, reason: 'version-mismatch' });
    const text = encodeCache(content);
    expect(decodeCache(text.slice(0, text.length / 2), expected)).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(decodeCache('[1,2]', expected)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('drops a cache of another source, location or real path', () => {
    const text = encodeCache(content);
    for (const change of [{ sourceId: 'demo:other' }, { location: '/x' }, { realPath: '/y' }]) {
      expect(decodeCache(text, { ...expected, ...change })).toEqual({
        ok: false,
        reason: 'path-mismatch',
      });
    }
  });

  it('drops a field of the wrong type or a cursor out of range', () => {
    const wrongType = edited((raw) => {
      raw.lastGood.result.workspace.spaces[0].intents[0].slug = 7;
    });
    expect(decodeCache(wrongType, expected)).toEqual({ ok: false, reason: 'invalid' });
    const pastEnd = edited((raw) => {
      const cursor = raw.cursors[0][1];
      cursor.readOffset = cursor.size + 1;
    });
    expect(decodeCache(pastEnd, expected)).toEqual({ ok: false, reason: 'invalid' });
    const longTail = edited((raw) => {
      raw.cursors[0][1].tailLength = 16_385;
    });
    expect(decodeCache(longTail, expected)).toEqual({ ok: false, reason: 'invalid' });
    const badEnum = edited((raw) => {
      raw.lastGood.result.issues = [{ sourceId: ORDERS, filePath: 'x', line: null, reason: 'zzz' }];
    });
    expect(decodeCache(badEnum, expected)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('refuses __proto__, constructor and prototype as free keys', () => {
    for (const name of ['__proto__', 'constructor', 'prototype']) {
      const text = encodeCache(content).replace(
        '"fields":{',
        `"fields":{${JSON.stringify(name)}:"x",`,
      );
      expect(decodeCache(text, expected), name).toEqual({ ok: false, reason: 'invalid' });
    }
    const phase = edited((raw) => {
      raw.lastGood.result.workspace.spaces[0].intents[0].phaseProgress = { constructor: 'Active' };
    });
    expect(decodeCache(phase, expected)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('copies only known fields: unknown ones never reach the result', () => {
    const text = edited((raw) => {
      raw.extra = 'unknown';
      raw.lastGood.result.workspace.extra = { secret: 1 };
      raw.cursors[0][1].extra = true;
    });
    const decoded = decodeCache(text, expected);
    if (!decoded.ok) throw new Error('expected ok');
    expect(decoded.value).toEqual(content);
    expect(JSON.stringify(decoded.value.lastGood)).not.toContain('secret');
  });

  it('drops cursors and results that belong to another source', () => {
    const foreignCursor = edited((raw) => {
      raw.cursors[0][0] = 'demo:other:aidlc/x.md';
    });
    expect(decodeCache(foreignCursor, expected)).toEqual({ ok: false, reason: 'invalid' });
    const foreignResult = edited((raw) => {
      raw.lastGood.result.source.sourceId = 'demo:other';
    });
    expect(decodeCache(foreignResult, expected)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('measures the 64 MiB limit in UTF-8 bytes', () => {
    expect(MAX_CACHE_BYTES).toBe(64 * 1024 * 1024);
    expect(isTooLarge('가'.repeat(10), 30)).toBe(false);
    expect(isTooLarge('가'.repeat(10), 29)).toBe(true);
    expect(isTooLarge('a'.repeat(31), 30)).toBe(true);
    expect(isTooLarge(encodeCache(content))).toBe(false);
  });
});
