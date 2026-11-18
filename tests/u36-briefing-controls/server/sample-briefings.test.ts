// U36 sample file parse (BR368.1, BR368.4; reliability-design.md RD-4): a good file, a text that is
// not JSON, another version or marker, one broken sample left out while the others stay, a second
// sample of the same scope and language left out, and the marker value. Every value is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import {
  SAMPLE_FILE_MARKER,
  parseSampleFile,
  sampleKeyOf,
} from '../../../src/server/u11-briefing/briefing/sample-briefings.ts';

const HASH = 'c'.repeat(64);
const sentence = (text: string) => ({ text, factIds: ['f-1'] });
const output = {
  summary: sentence('요약'),
  verdict: 'watch',
  items: [sentence('하나'), sentence('둘'), sentence('셋')],
  anomalyNotes: [],
  nextDecisions: [],
};
const sample = (key: string, lang: string, extra: Record<string, unknown> = {}) => ({
  scope: { kind: 'space', key },
  lang,
  packHash: HASH,
  output,
  ...extra,
});
const file = (samples: unknown[], head: Record<string, unknown> = {}) =>
  JSON.stringify({ schemaVersion: 1, marker: SAMPLE_FILE_MARKER, samples, ...head });

describe('U36 sample file (RD-4)', () => {
  it('reads every good sample under its scope and language key', () => {
    const parsed = parseSampleFile(file([sample('k/a', 'ko'), sample('k/a', 'en')]));
    expect(parsed.ok && [...parsed.samples.keys()]).toEqual([
      sampleKeyOf('space', 'k/a', 'ko'),
      sampleKeyOf('space', 'k/a', 'en'),
    ]);
    expect(parsed.ok && parsed.dropped).toBe(0);
  });

  it('gives no sample for a text that is not JSON, another shape, version or marker', () => {
    expect(parseSampleFile('{not json')).toEqual({ ok: false, reason: 'not-json' });
    expect(parseSampleFile('[]')).toEqual({ ok: false, reason: 'bad-shape' });
    expect(parseSampleFile(file([], { schemaVersion: 2 }))).toEqual({
      ok: false,
      reason: 'version',
    });
    expect(parseSampleFile(file([], { marker: 'other' }))).toEqual({
      ok: false,
      reason: 'marker',
    });
  });

  it('leaves one broken sample out and keeps the others (BR368.4)', () => {
    const broken = [
      sample('k/b', 'ko', { packHash: 'short' }),
      sample('k/c', 'de'),
      { ...sample('k/d', 'ko'), scope: { kind: 'org', key: 'x' } },
      { ...sample('k/e', 'ko'), scope: { kind: 'space', key: '' } },
      sample('k/f', 'ko', { output: { ...output, verdict: 'great' } }),
      sample('k/g', 'ko', { extra: true }),
      'not an object',
      { ...sample('k/h', 'ko'), scope: 'k/h' },
    ];
    const parsed = parseSampleFile(file([...broken, sample('k/a', 'ko')]));
    expect(parsed.ok && parsed.dropped).toBe(broken.length);
    expect(parsed.ok && [...parsed.samples.keys()]).toEqual([sampleKeyOf('space', 'k/a', 'ko')]);
  });

  it('keeps the first of two samples of one scope and language', () => {
    const second = sample('k/a', 'ko', { packHash: 'd'.repeat(64) });
    const parsed = parseSampleFile(file([sample('k/a', 'ko'), second]));
    expect(parsed.ok && parsed.dropped).toBe(1);
    expect(parsed.ok && parsed.samples.get(sampleKeyOf('space', 'k/a', 'ko'))?.packHash).toBe(HASH);
  });

  it('marks the file with atlas-briefing-samples-v1 (SERVER_ONLY_TEXTS)', () => {
    expect(SAMPLE_FILE_MARKER).toBe('atlas-briefing-samples-v1');
  });
});
