// U14 shared contract C29 (src/shared/contracts/progress.ts) and the C2 IntentSummary fields U14
// must leave as they are (the progress is a new route; the list answer does not change, NFR7.51).
import { describe, expect, it } from 'vitest';
import {
  INTENT_PROGRESS_REQUIRED_FIELDS,
  MAX_COST_KEYS,
  MAX_COST_QUERY_LENGTH,
  MAX_PROGRESS_KEYS,
  MAX_PROGRESS_KEYS_LENGTH,
  type IntentProgress,
  type IntentSummary,
} from '../../../src/shared/contracts/index.ts';

describe('U14 intent progress contract (C29)', () => {
  it('lists the four C29 fields in order and a row carries exactly those', () => {
    expect(INTENT_PROGRESS_REQUIRED_FIELDS).toEqual([
      'intentKey',
      'completed',
      'doneStages',
      'totalStages',
    ]);
    const row: IntentProgress = {
      intentKey: 'github.com/demo/app/default/261101-x',
      completed: true,
      doneStages: 3,
      totalStages: 4,
    };
    expect(Object.keys(row)).toEqual([...INTENT_PROGRESS_REQUIRED_FIELDS]);
  });

  it('bounds a request to 50 keys and 8,000 characters, the U5 batch limits', () => {
    expect(MAX_PROGRESS_KEYS).toBe(50);
    expect(MAX_PROGRESS_KEYS_LENGTH).toBe(8_000);
    expect(MAX_PROGRESS_KEYS).toBe(MAX_COST_KEYS);
    expect(MAX_PROGRESS_KEYS_LENGTH).toBe(MAX_COST_QUERY_LENGTH);
  });

  it('keeps the IntentSummary fields of the list answer unchanged', () => {
    const summary: IntentSummary = {
      intentKey: 'k/s/261101-x',
      spaceKey: 'k/s',
      label: 'x',
      scope: 'feature',
      status: 'complete',
      currentStage: null,
      startedAt: null,
      harness: 'claude',
      projectKey: 'k',
      orgKey: 'org',
      orgName: 'Org',
      projectName: 'Project',
      spaceName: 's',
    };
    expect(Object.keys(summary)).toEqual([
      'intentKey',
      'spaceKey',
      'label',
      'scope',
      'status',
      'currentStage',
      'startedAt',
      'harness',
      'projectKey',
      'orgKey',
      'orgName',
      'projectName',
      'spaceName',
    ]);
  });
});
