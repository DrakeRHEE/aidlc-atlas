import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 shared contract changes (BR449.1, BR441.2, BR442.5, BR442.7; NFR5.441; C50, C52, C55): the
// org scope kind, the optional scope key and request field, the org fact limit and subject kind
// first in the sort order - every *_REQUIRED_FIELDS list as it was; and the two org samples of
// demo/briefing-samples.json pass the sample file check with the kind 'org' and the key 'org'
// (an org sample with another key is left out). Made-up values beside the demo file.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BRIEFING_OUTPUT_REQUIRED_FIELDS,
  BRIEFING_REQUIRED_FIELDS,
  FACT_LIMITS,
  FACT_PACK_REQUIRED_FIELDS,
  FACT_SUBJECT_KINDS,
  type BriefingRequest,
  type BriefingScopeKind,
  type BriefingScopeRef,
} from '../../../src/shared/contracts/index.ts';
import {
  ORG_SCOPE_KEY,
  parseSampleFile,
  sampleKeyOf,
  SAMPLE_FILE_MARKER,
} from '../../../src/server/u11-briefing/briefing/sample-briefings.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

describe('U44 contracts (BR449.1, NFR5.441)', () => {
  it('adds org as an optional scope key and request field; the required lists stay', () => {
    const org: BriefingScopeRef = { kind: 'org', label: 'organization' };
    const request: BriefingRequest = { scope: 'org', lang: 'ko', packHash: 'a'.repeat(64) };
    const kinds: BriefingScopeKind[] = ['org', 'space', 'intent'];
    expect([org.key, request.spaceKey, request.intentKey, kinds.length]).toEqual([
      undefined,
      undefined,
      undefined,
      3,
    ]);
    expect(BRIEFING_REQUIRED_FIELDS.BriefingState).toEqual([
      'scope',
      'lang',
      'state',
      'packHash',
      'sample',
    ]);
    expect(BRIEFING_REQUIRED_FIELDS.BriefingRequest).toEqual(['lang', 'packHash']);
    expect(FACT_PACK_REQUIRED_FIELDS.FactPack).toEqual([
      'schemaVersion',
      'scope',
      'asOf',
      'stale',
      'facts',
    ]);
    expect(BRIEFING_OUTPUT_REQUIRED_FIELDS.BriefingOutput).toHaveLength(5);
  });

  it('gives the org scope the limit 150 and its subject kind first in the sort order', () => {
    expect(FACT_LIMITS.org).toBe(150);
    expect(FACT_LIMITS.space).toBe(FACT_LIMITS.org);
    expect(FACT_SUBJECT_KINDS[0]).toBe('org');
    expect(FACT_SUBJECT_KINDS.slice(1)).toEqual(['space', 'intent', 'stage', 'person']);
    expect(ORG_SCOPE_KEY).toBe('org');
  });

  it('reads the two org samples of the demo file and leaves an org sample with another key out', () => {
    const text = readFileSync(join(APP_ROOT, 'demo', 'briefing-samples.json'), 'utf8');
    const parsed = parseSampleFile(text);
    const ko = parsed.ok ? parsed.samples.get(sampleKeyOf('org', 'org', 'ko')) : undefined;
    const en = parsed.ok ? parsed.samples.get(sampleKeyOf('org', 'org', 'en')) : undefined;
    expect([ko?.scope, en?.scope]).toEqual([
      { kind: 'org', key: 'org' },
      { kind: 'org', key: 'org' },
    ]);
    expect(ko?.packHash).toBe(en?.packHash);
    const raw = JSON.parse(text) as { samples: Array<{ scope: unknown }> };
    const org = raw.samples.find((x) => JSON.stringify(x.scope).includes('"org"'))!;
    const other = { ...org, scope: { kind: 'org', key: 'all' } };
    const file = JSON.stringify({ schemaVersion: 1, marker: SAMPLE_FILE_MARKER, samples: [other] });
    const again = parseSampleFile(file);
    expect(again.ok && [again.samples.size, again.dropped]).toEqual([0, 1]);
  });
});
