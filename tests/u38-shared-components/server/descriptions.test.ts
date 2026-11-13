// U38 screen descriptions (AC6.1.1; NFR2.382, NFR4.381; security-design.md S2): the eight new
// one-line page descriptions are fixed texts in Korean and English - never empty, with no
// placeholder ({…}) a record value could fill - each under its own unit's key prefix, and the new
// shared texts come in ko / en pairs.
import { describe, expect, it } from 'vitest';
import { VISUAL_MESSAGES } from '../../../src/web/app-shell/visual/messages.ts';
import { U1_MESSAGES } from '../../../src/web/u1-walking-skeleton/messages.ts';
import { U2_MESSAGES } from '../../../src/web/u2-ingestion/messages.ts';
import { U3_MESSAGES } from '../../../src/web/u3-hierarchy-people/messages.ts';
import { U4_MESSAGES } from '../../../src/web/u4-decisions-time/messages.ts';

/** functional-spec.md section 3: the eight screens that had no description. */
const DESCRIPTIONS = [
  [U3_MESSAGES, 'u3.dashboard.description'],
  [U1_MESSAGES, 'u1.explorer.description'],
  [U2_MESSAGES, 'u2.settings.description'],
  [U3_MESSAGES, 'u3.orgs.description'],
  [U3_MESSAGES, 'u3.project.description'],
  [U3_MESSAGES, 'u3.intents.description'],
  [U4_MESSAGES, 'u4.detail.description'],
  [U4_MESSAGES, 'u4.search.description'],
] as const;

describe('new screen descriptions (S2, NFR2.382)', () => {
  it('has a non-empty fixed ko and en text with no placeholder for each of the eight', () => {
    const bad: string[] = [];
    for (const [bundle, key] of DESCRIPTIONS) {
      for (const lang of ['ko', 'en'] as const) {
        const text = bundle[lang][key];
        if (!text?.trim()) bad.push(`${lang} ${key}: empty`);
        else if (text.includes('{')) bad.push(`${lang} ${key}: placeholder`);
      }
    }
    expect(bad).toEqual([]);
    expect(DESCRIPTIONS).toHaveLength(8);
  });

  it('keeps the new shared texts in ko / en pairs, the source badges without parentheses', () => {
    const shared = [
      'u10.visual.delta.bigUp',
      'u10.visual.delta.bigDown',
      'u10.visual.delta.exact',
      'u10.visual.cell.empty',
      'u10.visual.tableView.showTable',
      'u10.visual.tableView.showChart',
      'u10.visual.tableView.nowTable',
      'u10.visual.tableView.nowChart',
    ];
    expect(shared.map((k) => [VISUAL_MESSAGES.ko[k], VISUAL_MESSAGES.en[k]])).toEqual([
      ['크게 늘어남', 'Sharply up'],
      ['크게 줄어듦', 'Sharply down'],
      ['정확한 값: {value}', 'Exact value: {value}'],
      ['값 없음', 'No value'],
      ['표로 보기', 'Show as table'],
      ['차트로 보기', 'Show as chart'],
      ['표로 바뀜', 'Now showing the table'],
      ['차트로 바뀜', 'Now showing the chart'],
    ]);
    expect([
      U3_MESSAGES.ko['u3.people.origin.mapping'],
      U3_MESSAGES.ko['u3.people.origin.git'],
    ]).toEqual(['매핑표', 'git']);
    expect([U2_MESSAGES.ko['u2.crumb.dashboard'], U2_MESSAGES.en['u2.crumb.dashboard']]).toEqual([
      '대시보드',
      'Dashboard',
    ]);
  });
});
