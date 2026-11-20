import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 instructions by scope kind (BR443.1; review R-07): promptFor('org') gives ORG_PROMPT_VERSION
// and the org instructions - the same lines as the U34 text but its first line, plus one line
// about the subjects - and the space and intent kinds give PROMPT_VERSION and
// BRIEFING_INSTRUCTIONS. Build and Test loop-back 2 moved u44-1 / u34-1 to u44-2 / u33-2.
import { describe, expect, it } from 'vitest';
import {
  BRIEFING_INSTRUCTIONS,
  ORG_BRIEFING_INSTRUCTIONS,
  ORG_PROMPT_VERSION,
  PROMPT_VERSION,
  promptFor,
} from '../../../src/server/u11-briefing/briefing/prompt.ts';

describe('U44 promptFor (BR443.1)', () => {
  // Build and Test loop-back 2: the shared limit lines moved both versions (u44-2, u33-2).
  it('gives the org scope u44-2 and its own instructions', () => {
    expect(promptFor('org')).toEqual({
      version: ORG_PROMPT_VERSION,
      instructions: ORG_BRIEFING_INSTRUCTIONS,
    });
    expect(ORG_PROMPT_VERSION).toBe('u44-2');
    const org = ORG_BRIEFING_INSTRUCTIONS.split('\n');
    const team = BRIEFING_INSTRUCTIONS.split('\n');
    expect(org[0]).toContain('head of an organization');
    expect(org[1]).toContain('subject kind is space is about one team');
    expect(org.slice(2)).toEqual(team.slice(1));
  });

  it('gives the space and intent scopes u33-2 and the shared instructions', () => {
    for (const kind of ['space', 'intent'] as const) {
      expect(promptFor(kind)).toEqual({ version: 'u33-2', instructions: BRIEFING_INSTRUCTIONS });
    }
    expect(PROMPT_VERSION).toBe('u33-2');
    expect(BRIEFING_INSTRUCTIONS.split('\n')).toHaveLength(15);
  });
});
