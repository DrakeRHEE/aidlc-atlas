// U35 model names (BR356.1, Q2 A, Q3 A; logical-components.md LC-4, scalability-design.md SCD-3):
// a known id shows its name with or without a profile prefix, an unknown id (fake and sample
// included) shows itself, the suggestions are the table's global profiles with the default first,
// the table stays within 20 rows, and the file imports nothing (it is pure and shared).
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  baseModelId,
  DEFAULT_MODEL_ID,
  isGlobalProfile,
  MODEL_NAMES,
  MODEL_SUGGESTIONS,
  modelLabel,
} from '../../../src/shared/briefing-models.ts';

describe('U35 model names (BR356.1)', () => {
  it('names a known id with any known profile prefix and without one', () => {
    expect(modelLabel('global.anthropic.claude-opus-5-5')).toBe('Claude Opus 5.5');
    expect(modelLabel('us.anthropic.claude-sonnet-5-5')).toBe('Claude Sonnet 5.5');
    expect(modelLabel('us-gov.anthropic.claude-haiku-5-5')).toBe('Claude Haiku 5.5');
    expect(modelLabel('anthropic.claude-fable-5-1')).toBe('Claude Fable 5.1');
  });

  it('takes the prefix off known prefixes only', () => {
    expect(baseModelId('apac.anthropic.claude-opus-5')).toBe('anthropic.claude-opus-5');
    expect(baseModelId('xx.anthropic.claude-opus-5')).toBe('xx.anthropic.claude-opus-5');
    expect(baseModelId('global.meta.llama')).toBe('global.meta.llama');
    expect(baseModelId('.anthropic.x')).toBe('.anthropic.x');
    expect(baseModelId('fake')).toBe('fake');
  });

  it('shows an unknown id, fake and sample as they are (Q2 A)', () => {
    expect(modelLabel('global.anthropic.claude-opus-9-9')).toBe('global.anthropic.claude-opus-9-9');
    expect(modelLabel('fake')).toBe('fake');
    expect(modelLabel('sample')).toBe('sample');
  });

  it('suggests the global profiles of the table with the default first (Q3 A)', () => {
    expect(MODEL_SUGGESTIONS[0]).toEqual({ value: DEFAULT_MODEL_ID, label: 'Claude Opus 5.5' });
    expect(MODEL_SUGGESTIONS).toHaveLength(MODEL_NAMES.length);
    expect(MODEL_SUGGESTIONS.every((s) => isGlobalProfile(s.value))).toBe(true);
    expect(MODEL_SUGGESTIONS.every((s) => modelLabel(s.value) === s.label)).toBe(true);
    expect(isGlobalProfile('us.anthropic.claude-opus-5-5')).toBe(false);
  });

  it('keeps at most 20 rows with unique ids and imports nothing (SCD-3, LC-4)', () => {
    expect(MODEL_NAMES.length).toBeLessThanOrEqual(20);
    expect(new Set(MODEL_NAMES.map((r) => r.baseId)).size).toBe(MODEL_NAMES.length);
    const source = readFileSync('src/shared/briefing-models.ts', 'utf8');
    expect(source).not.toMatch(/^\s*import\s/m);
    expect(source).not.toMatch(/\brequire\(|\bimport\(/);
  });
});
