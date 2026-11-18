// U36 contracts (C50-C53 change lines; NFR5.361): every new field is optional - values typed by
// the contracts without them still compile and the required-field lists are as they were - and
// the new constant lists hold their values. Every value is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import {
  BRIEFING_BLOCK_CODES,
  BRIEFING_CONFLICT_REASONS,
  BRIEFING_CONSENT_FIELDS,
  BRIEFING_CONSENT_STATES,
  BRIEFING_OUTPUT_REQUIRED_FIELDS,
  BRIEFING_REQUIRED_FIELDS,
  BRIEFING_ROUTINGS,
  BRIEFING_SETTINGS_CONFLICTS,
  BRIEFING_SETTINGS_REASONS,
  FACT_PACK_REQUIRED_FIELDS,
  type BriefingPreview,
  type BriefingSettingsUpdate,
  type BriefingSettingsView,
  type BriefingState,
} from '../../../src/shared/contracts/index.ts';
import { routingOf, routingPrefixOf } from '../../../src/shared/briefing-routing.ts';

describe('U36 contract additions (NFR5.361)', () => {
  it('keeps the U33-U35 shapes valid without any U36 field', () => {
    const state: BriefingState = {
      scope: { kind: 'space', key: 'github.com/demo-u36/p/default', label: 'default' },
      lang: 'ko',
      state: 'ready',
      packHash: 'a'.repeat(64),
      sample: false,
    };
    const view: BriefingSettingsView = {
      sampleMode: false,
      profileName: '',
      region: 'us-east-1',
      modelId: 'global.anthropic.claude-opus-5-5',
    };
    const update: BriefingSettingsUpdate = { region: 'eu-west-3' };
    const preview: BriefingPreview = {
      packHash: '',
      factCounts: [],
      pseudonymCount: 0,
      estimatedInputTokens: 0,
      model: 'fake',
      usage: { used: 0, limit: 20, periodDays: 1 },
      blocked: { code: 'disabled' },
    };
    expect([state.usage, view.sampleMode ? null : view.enabled, update.consentFor]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect(preview.pack).toBeUndefined();
  });

  it('keeps every required-field list as it was (C50, C52, C55, C56)', () => {
    expect(BRIEFING_REQUIRED_FIELDS.BriefingState).toEqual([
      'scope',
      'lang',
      'state',
      'packHash',
      'sample',
    ]);
    expect(BRIEFING_REQUIRED_FIELDS.BriefingRequest).toEqual(['lang', 'packHash']);
    expect(Object.keys(BRIEFING_REQUIRED_FIELDS)).toEqual([
      'BriefingState',
      'BriefingView',
      'BriefingSentence',
      'BriefingEvidence',
      'BriefingRequest',
    ]);
    expect(FACT_PACK_REQUIRED_FIELDS.FactPack).toEqual([
      'schemaVersion',
      'scope',
      'asOf',
      'stale',
      'facts',
    ]);
    expect(Object.keys(BRIEFING_OUTPUT_REQUIRED_FIELDS)).toEqual([
      'BriefingOutput',
      'OutputSentence',
    ]);
  });

  it('holds the new constant values (C50-C53, BR362.2, BR363.1, BR366.6)', () => {
    expect(BRIEFING_CONFLICT_REASONS).toEqual([
      'pack-changed',
      'regenerate-not-needed',
      'consent-stale',
    ]);
    expect(BRIEFING_SETTINGS_CONFLICTS).toEqual(['consent-required', 'sample-mode']);
    expect(BRIEFING_SETTINGS_REASONS).toEqual([
      'invalid',
      'unknown-region',
      'invalid-model',
      'secret-like',
      'not-positive',
      'empty',
    ]);
    expect(BRIEFING_BLOCK_CODES).toEqual([
      'token-limit',
      'count-limit',
      'consent-required',
      'disabled',
    ]);
    expect(BRIEFING_CONSENT_STATES).toEqual(['none', 'valid', 'needs-renewal']);
    expect(BRIEFING_CONSENT_FIELDS).toEqual([
      'profileName',
      'region',
      'modelId',
      'packSchemaVersion',
    ]);
    expect(BRIEFING_ROUTINGS).toEqual(['single', 'geography', 'global']);
  });

  it('reads the routing and its prefix from the model id (BR363.1, shared with the screen)', () => {
    expect(routingOf('global.anthropic.claude-opus-5-5')).toBe('global');
    expect(routingOf('anthropic.claude-opus-5-5')).toBe('single');
    expect(routingOf('us.anthropic.claude-opus-5-5')).toBe('geography');
    expect(routingOf('xx.anthropic.claude-opus-5-5')).toBe('geography');
    expect(routingPrefixOf('eu.anthropic.claude-opus-5-5')).toBe('eu');
    expect(routingPrefixOf('fake')).toBe('');
  });
});
