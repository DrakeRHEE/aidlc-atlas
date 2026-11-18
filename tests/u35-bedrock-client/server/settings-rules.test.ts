// U35 settings rules (BR355.1, BR355.2; security-design.md SD-7; reliability-design.md RD-5; C53):
// each field's right and wrong values with `default` refused, the Region edges, the three key
// shapes as secret-like before any shape, no false match on a long Pascal case name or the default
// model id, a partial PUT keeping the other fields, trimming, and the section parse. Every key is
// a made-up value in the shape of the AWS documentation examples.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BRIEFING_SETTINGS,
  hasShape,
  isSecretLike,
  mergeUpdate,
  parseBriefingSettings,
} from '../../../src/server/u11-briefing/briefing/settings-rules.ts';

const FAKE_KEY_ID = 'AKIAATLASTESTFAKE001';
const FAKE_SECRET = `atlasMadeUpSecret${'0'.repeat(20)}Xyz`;
const FAKE_TOKEN = 'atlas-made-up-bearer-token';
const LONG_PASCAL = 'AtlasBriefingInvokeOnlyProfileForBedrockUse';

describe('U35 field shapes (BR355.1)', () => {
  it('takes an empty profile or 1-64 allowed characters and refuses default', () => {
    for (const ok of ['', 'atlas-briefing', 'a.b_c@d+e=f-g', 'x'.repeat(64), 'Default']) {
      expect(hasShape('profileName', ok)).toBe(true);
    }
    for (const bad of ['default', 'x'.repeat(65), 'has space', 'a/b', 'a:b']) {
      expect(hasShape('profileName', bad)).toBe(false);
    }
  });

  it('takes the Region shapes including eusc-de-east-1 and us-gov-west-1', () => {
    const good = ['us-east-1', 'ap-northeast-2', 'us-gov-west-1', 'eusc-de-east-1', 'cn-north-1'];
    for (const ok of good) expect(hasShape('region', ok)).toBe(true);
    const wrong = ['', 'useast1', 'US-EAST-1', 'us-east', 'abcde-east-1', `us-${'a'.repeat(30)}-1`];
    for (const bad of wrong) expect(hasShape('region', bad)).toBe(false);
  });

  it('takes anthropic ids with or without a known profile prefix', () => {
    for (const ok of [
      'global.anthropic.claude-opus-5-5',
      'us-gov.anthropic.claude-haiku-5-5',
      'anthropic.claude-opus-4-8:0',
      'apac.anthropic.claude-sonnet-9-9',
    ]) {
      expect(hasShape('modelId', ok)).toBe(true);
    }
    const wrong = [
      '',
      'global.meta.llama',
      'xx.anthropic.claude',
      'anthropic.',
      `anthropic.${'a'.repeat(120)}`,
    ];
    for (const bad of wrong) expect(hasShape('modelId', bad)).toBe(false);
  });
});

describe('U35 key shapes (BR355.2)', () => {
  it('finds an access key id, a 40-character mixed secret and a known token value', () => {
    expect(isSecretLike(FAKE_KEY_ID, [])).toBe(true);
    expect(isSecretLike(`x-${FAKE_KEY_ID}`, [])).toBe(true);
    expect(isSecretLike(FAKE_SECRET, [])).toBe(true);
    expect(isSecretLike(FAKE_TOKEN, [FAKE_TOKEN])).toBe(true);
  });

  it('does not match a 43-character Pascal case name, the default model id or a short value', () => {
    expect(LONG_PASCAL).toHaveLength(43);
    expect(isSecretLike(LONG_PASCAL, [])).toBe(false);
    expect(isSecretLike(DEFAULT_BRIEFING_SETTINGS.modelId, [])).toBe(false);
    expect(isSecretLike('eusc-de-east-1', [])).toBe(false);
    expect(isSecretLike('abc', ['abc'])).toBe(false);
    expect(isSecretLike(`${'a'.repeat(39)}1A`.slice(0, 39), [])).toBe(false);
  });
});

describe('U35 PUT merge (BR355.1, BR355.2, C53)', () => {
  const current = { ...DEFAULT_BRIEFING_SETTINGS, profileName: 'atlas-saved' };

  // U36 (security-design.md SD-3): the U35 list of ignored U36 names is gone - the settings route
  // splits the body first, so mergeUpdate sees the three fields only and a U36 name here is `body`.
  it('changes only the sent fields, trimmed, and refuses a U36 name it is never given', () => {
    const result = mergeUpdate(current, { region: '  ap-northeast-2 ' }, []);
    expect(result).toEqual({ ok: true, value: { ...current, region: 'ap-northeast-2' } });
    expect(mergeUpdate(current, { region: 'eu-west-3', enabled: true }, [])).toEqual({
      ok: false,
      body: true,
    });
  });

  it('gives each wrong field its reason and default the invalid reason', () => {
    expect(
      mergeUpdate(current, { profileName: 'default', region: 'mars', modelId: 'gpt' }, []),
    ).toEqual({
      ok: false,
      body: false,
      fields: [
        { field: 'profileName', reason: 'invalid' },
        { field: 'region', reason: 'unknown-region' },
        { field: 'modelId', reason: 'invalid-model' },
      ],
    });
    expect(mergeUpdate(current, { region: 7 }, [])).toEqual({
      ok: false,
      body: false,
      fields: [{ field: 'region', reason: 'unknown-region' }],
    });
  });

  it('refuses a key-like value as secret-like before any shape is looked at', () => {
    const result = mergeUpdate(current, { profileName: FAKE_KEY_ID, region: 'mars' }, []);
    expect(result).toEqual({
      ok: false,
      body: false,
      fields: [{ field: 'profileName', reason: 'secret-like' }],
    });
    expect(JSON.stringify(result)).not.toContain(FAKE_KEY_ID);
    expect(mergeUpdate(current, { modelId: ` ${FAKE_TOKEN} ` }, [FAKE_TOKEN])).toMatchObject({
      fields: [{ field: 'modelId', reason: 'secret-like' }],
    });
  });

  it('refuses a body that is not an object or has another field name', () => {
    expect(mergeUpdate(current, [], [])).toEqual({ ok: false, body: true });
    expect(mergeUpdate(current, null, [])).toEqual({ ok: false, body: true });
    expect(mergeUpdate(current, { accessKey: 'x' }, [])).toEqual({ ok: false, body: true });
  });
});

describe('U35 section parse (RD-5)', () => {
  const saved = { schemaVersion: 1, ...DEFAULT_BRIEFING_SETTINGS, profileName: 'atlas-saved' };

  it('reads a saved section and gives a missing field its default', () => {
    expect(parseBriefingSettings(saved)).toEqual({
      ...DEFAULT_BRIEFING_SETTINGS,
      profileName: 'atlas-saved',
    });
    expect(parseBriefingSettings({ schemaVersion: 1 })).toEqual(DEFAULT_BRIEFING_SETTINGS);
  });

  it('is null for another version, an unknown field, a non-string, a wrong shape or a key', () => {
    expect(parseBriefingSettings({ ...saved, schemaVersion: 2 })).toBeNull();
    expect(parseBriefingSettings({ ...saved, enabled: true })).toBeNull();
    expect(parseBriefingSettings({ ...saved, region: 1 })).toBeNull();
    expect(parseBriefingSettings({ ...saved, profileName: 'default' })).toBeNull();
    expect(parseBriefingSettings({ ...saved, profileName: FAKE_KEY_ID })).toBeNull();
    expect(parseBriefingSettings({ ...saved, profileName: FAKE_TOKEN }, [FAKE_TOKEN])).toBeNull();
  });
});
