// U46 report empty states (US12.1 AC12.1.1; BR461.1, BR462.1, BR462.2, BR463.2; S3): the
// bottleneck tab's two tables (one place, told apart by `<table id>-empty`), quality,
// organization comparison, rule spread, plugin spread and the activity heatmap draw the U22 kit
// inside their test ids with today's sentence as the title. The bottleneck place has no ✓
// (an empty wait list cannot be told from no activity). Made-up analytics answers.
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { BottleneckTab } from '../../../src/web/u8-reports-analytics/BottleneckTab.tsx';
import { OrgComparisonTab } from '../../../src/web/u8-reports-analytics/OrgComparisonTab.tsx';
import { QualityTab } from '../../../src/web/u8-reports-analytics/QualityTab.tsx';
import { RuleSpreadTab } from '../../../src/web/u8-reports-analytics/RuleSpreadTab.tsx';
import { PluginSpreadTab } from '../../../src/web/u8-reports-analytics/spread/index.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { renderInShell } from '../../u14-polish-fixes/web/helpers.tsx';
import {
  activityOf,
  makeU8Fake,
  u8Handlers,
  type FakeU8,
} from '../../u8-reports-analytics/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

let fake: FakeU8;
beforeEach(() => {
  fake = makeU8Fake();
  const handlers = u8Handlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
});

/** The kit inside a place's test id, once the lazy chunk is in. */
// The lazy chunk's first transform can take a moment on a loaded runner (U16 way).
async function kitIn(testId: string, timeout = 4000) {
  const place = await screen.findByTestId(testId, {}, { timeout });
  return within(place).findByTestId('empty-state', {}, { timeout });
}

const titleOf = (kit: HTMLElement) => within(kit).getByTestId('empty-state-title').textContent;
const descriptionOf = (kit: HTMLElement) =>
  within(kit).getByTestId('empty-state-description').textContent;

describe('U46 report tab empty states (AC12.1.1)', () => {
  it('draws one kit per bottleneck table, told apart by the table id, without the ✓ tone', async () => {
    renderInShell(<BottleneckTab data={{ byStage: [], byOrg: [] }} allTime={false} />);
    const stage = await kitIn('u8-bottleneck-stage-empty');
    const org = await kitIn('u8-bottleneck-org-empty');
    for (const kit of [stage, org]) {
      expect(titleOf(kit)).toBe('이 기간에 승인 대기 기록이 없습니다');
      expect(descriptionOf(kit)).toBe('기간을 넓히면 승인 대기 시간이 나올 수 있습니다');
      expect(kit.dataset.positive).toBe('false');
    }
    expect(
      within(screen.getByTestId('u8-bottleneck-stage')).getAllByTestId('empty-state'),
    ).toHaveLength(1);
  });

  it('draws the empty quality table as the kit', async () => {
    renderInShell(<QualityTab data={{ granularity: 'week', buckets: [], coverage: 'none' }} />);
    const kit = await kitIn('u8-quality-empty');
    expect(titleOf(kit)).toBe('이 기간에 리뷰 기록이 없습니다');
    expect(descriptionOf(kit)).toBe('리뷰가 기록되면 판정과 지적 수가 보입니다');
  });

  it('draws the empty organization comparison as the kit', async () => {
    renderInShell(<OrgComparisonTab data={{ rows: [] }} />);
    const kit = await kitIn('u8-org-empty');
    expect(titleOf(kit)).toBe('조직이 없습니다');
    expect(descriptionOf(kit)).toBe('프로젝트를 조직에 지정하면 조직끼리 비교할 수 있습니다');
  });

  it('draws the empty rule spread as the kit, without the per-space table', async () => {
    renderInShell(<RuleSpreadTab data={{ groups: [], bySpace: [] }} />);
    const kit = await kitIn('u8-rules-empty');
    expect(titleOf(kit)).toBe('학습된 규칙이 아직 없습니다');
    expect(descriptionOf(kit)).toBe('팀이 학습한 규칙을 승인하면 여기에 모입니다');
    expect(screen.queryByTestId('u8-rules-by-space')).toBeNull();
  });

  it('draws the empty plugin spread as the kit (the lazy plugin-spread body)', async () => {
    renderInShell(<PluginSpreadTab data={{ rows: [] }} />);
    const kit = await kitIn('u8-spread-empty');
    expect(titleOf(kit)).toBe('합성된 플러그인 없음');
    expect(descriptionOf(kit)).toBe('플러그인을 합성한 인텐트가 생기면 퍼진 정도가 보입니다');
  });

  it('draws the empty heatmap of a period as the kit (the lazy report-charts body)', async () => {
    fake.activity = (period, humanOnly) => {
      const empty = activityOf(period, humanOnly);
      return { ...empty, cells: empty.cells.map((row) => row.map(() => 0)), max: 0, total: 0 };
    };
    renderApp('/reports?preset=custom&from=2026-10-01&to=2026-10-31');
    const kit = await kitIn('u8-heatmap-empty', 15_000);
    expect(titleOf(kit)).toBe('이 기간에는 활동이 없습니다');
    expect(descriptionOf(kit)).toBe('기간을 바꾸면 다른 주의 활동을 볼 수 있습니다');
    expect(screen.queryByTestId('u8-heatmap-grid')).toBeNull();
  });

  it('uses the English wording of a report place in en', async () => {
    renderInShell(<QualityTab data={{ granularity: 'month', buckets: [], coverage: 'none' }} />, {
      lang: 'en',
    });
    const kit = await kitIn('u8-quality-empty');
    expect(titleOf(kit)).toBe('There are no reviews in this period');
    expect(descriptionOf(kit)).toBe('Verdicts and findings appear once reviews are recorded');
  });
});
