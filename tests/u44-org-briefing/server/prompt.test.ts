import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 instructions by scope kind (BR443.1; review R-07): promptFor('org') gives u44-1 and the org
// instructions - the same lines as the U34 text but its first line, plus one line about the
// subjects - and the space and intent kinds give PROMPT_VERSION u34-1 and BRIEFING_INSTRUCTIONS as
// they were (the U34 instruction test reads them unchanged).
import { describe, expect, it } from 'vitest';
import {
  BRIEFING_INSTRUCTIONS,
  ORG_BRIEFING_INSTRUCTIONS,
  ORG_PROMPT_VERSION,
  PROMPT_VERSION,
  promptFor,
} from '../../../src/server/u11-briefing/briefing/prompt.ts';

describe('U44 promptFor (BR443.1)', () => {
  it('gives the org scope u44-1 and its own instructions', () => {
    expect(promptFor('org')).toEqual({
      version: ORG_PROMPT_VERSION,
      instructions: ORG_BRIEFING_INSTRUCTIONS,
    });
    expect(ORG_PROMPT_VERSION).toBe('u44-1');
    const org = ORG_BRIEFING_INSTRUCTIONS.split('\n');
    const team = BRIEFING_INSTRUCTIONS.split('\n');
    expect(org[0]).toContain('head of an organization');
    expect(org[1]).toContain('subject kind is space is about one team');
    expect(org.slice(2)).toEqual(team.slice(1));
  });

  it('gives the space and intent scopes u34-1 and the U34 instructions', () => {
    for (const kind of ['space', 'intent'] as const) {
      expect(promptFor(kind)).toEqual({ version: 'u34-1', instructions: BRIEFING_INSTRUCTIONS });
    }
    expect(PROMPT_VERSION).toBe('u34-1');
    expect(BRIEFING_INSTRUCTIONS.split('\n')).toHaveLength(11);
  });
});
