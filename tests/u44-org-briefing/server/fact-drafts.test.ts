import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 moved draft helpers (LC-7a; PD-3 review R-01): fact-pack.ts re-exports the moved names as
// the same objects, the totals helper gives the space pack's facts unchanged without the option
// and the 'organization:<status>' labels with it, the two new sources are in the closed table
// with no glossary term, and the limit keeps its U33 order. Made-up values.
import { describe, expect, it } from 'vitest';
import * as drafts from '../../../src/server/u11-briefing/briefing/fact-drafts.ts';
import * as pack from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import { spaceInput } from '../../u33-briefing-thread/fixtures/packs.ts';

const subject = { kind: 'space', label: 'default' } as const;

describe('U44 fact drafts (LC-7a)', () => {
  it('re-exports the moved names from fact-pack.ts as the very same values', () => {
    expect([pack.FACT_SOURCES, pack.FactPackError, pack.limitLayers]).toEqual([
      drafts.FACT_SOURCES,
      drafts.FactPackError,
      drafts.limitLayers,
    ]);
    expect(pack.FACT_SOURCES).toBe(drafts.FACT_SOURCES);
  });

  it('keeps one plain label for both counts without the option, as the space pack did', () => {
    const facts = drafts.totalFacts(subject, spaceInput());
    const status = facts.filter((d) => d.source === 'u3.directory.status');
    expect(status.map((d) => [d.subject.label, d.value])).toEqual([
      ['default', 6],
      ['default', 4],
    ]);
    expect(facts.filter((d) => d.source === 'u9.trace.state').map((d) => d.subject.label)).toEqual([
      'default:traced',
      'default:none',
    ]);
    expect(facts.find((d) => d.source === 'u5.ledger.spaceTotalCents')?.termId).toBe('cost');
  });

  it('labels the two counts by status with the option (the organization totals)', () => {
    const org = { kind: 'org', label: 'organization' } as const;
    const facts = drafts.totalFacts(org, spaceInput({ unresolvedLinks: null }), true);
    expect(facts.filter((d) => d.kind === 'intent-status').map((d) => d.subject)).toEqual([
      { kind: 'org', label: 'organization:in-progress' },
      { kind: 'org', label: 'organization:complete' },
    ]);
    expect(facts.some((d) => d.kind === 'governance')).toBe(false);
    expect(facts.find((d) => d.kind === 'elapsed')?.subject).toEqual(org);
  });

  it('closes the source table with the two new names (no term) and refuses another', () => {
    expect(drafts.FACT_SOURCES).toEqual(
      expect.arrayContaining(['u11.spaceStatus.blocked', 'u4.timeline.waitMax']),
    );
    const blocked = drafts.draft('intent-status', subject, 2, 'count', 'u11.spaceStatus.blocked');
    const wait = drafts.draft('wait', subject, 3, 'hours', 'u4.timeline.waitMax');
    expect([blocked.termId, wait.termId]).toEqual([undefined, undefined]);
    expect(() => drafts.draft('wait', subject, 3, 'hours', 'made.up' as never)).toThrow(
      drafts.FactPackError,
    );
    expect(() => drafts.draft('wait', subject, 'Free text', 'enum', 'u3.directory.status')).toThrow(
      drafts.FactPackError,
    );
  });
});
