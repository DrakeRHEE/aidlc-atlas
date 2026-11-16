// U46 cost empty states (US12.1 AC12.1.1; BR461.1, BR463.2; S3): the model and agent share
// tables (entry) and the model and agent donuts (lazy cost-charts body) are one place
// `cost.share`, told apart on the screen by `<table or donut id>-empty`; the daily line without
// points is `cost.daily` (`u5-daily-empty`). Each draws the U22 kit with today's sentence as the
// title. Made-up values typed by the C6 / C21 contracts.
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CostDaily } from '../../../src/shared/contracts/index.ts';
import { CostShareDonut } from '../../../src/web/u5-cost/charts/CostShareDonut.tsx';
import { DailyCostLine, DailyTable } from '../../../src/web/u5-cost/charts/DailyCostLine.tsx';
import { ChartMessages } from '../../../src/web/u5-cost/charts/messages.ts';
import { ShareBars } from '../../../src/web/u5-cost/ShareBars.tsx';
import { renderInShell } from '../../u14-polish-fixes/web/helpers.tsx';

/** The kit inside a place's test id, once the lazy chunk is in. */
async function kitIn(testId: string) {
  // The lazy chunk's first transform can take a moment on a loaded runner (U16 way).
  return within(await screen.findByTestId(testId, {}, { timeout: 4000 })).findByTestId(
    'empty-state',
    {},
    { timeout: 4000 },
  );
}

const titleOf = (kit: HTMLElement) => within(kit).getByTestId('empty-state-title').textContent;
const descriptionOf = (kit: HTMLElement) =>
  within(kit).getByTestId('empty-state-description').textContent;

const noDays: CostDaily = {
  level: 'org',
  key: null,
  from: null,
  to: null,
  clipped: false,
  hasCostEver: true,
  points: [],
};

describe('U46 cost empty states (AC12.1.1)', () => {
  it('draws one kit per share table, told apart by the table id', async () => {
    renderInShell(
      <>
        <ShareBars
          titleKey="u5.share.byModel"
          side="model"
          rows={[]}
          diffUsd="0.00"
          testId="u5-share-model"
        />
        <ShareBars
          titleKey="u5.share.byAgent"
          side="agent"
          rows={[]}
          diffUsd="0.00"
          testId="u5-share-agent"
        />
      </>,
    );
    const model = await kitIn('u5-share-model-empty');
    const agent = await kitIn('u5-share-agent-empty');
    for (const kit of [model, agent]) {
      expect(titleOf(kit)).toBe('나눠 볼 비용이 없습니다.');
      expect(descriptionOf(kit)).toBe('비용이 기록되면 모델·에이전트별 몫이 보입니다');
    }
    // Each table holds its own place only (no id drawn twice).
    expect(screen.getAllByTestId('u5-share-model-empty')).toHaveLength(1);
    expect(within(screen.getByTestId('u5-share-model')).getAllByTestId('empty-state')).toHaveLength(
      1,
    );
  });

  it('draws one kit per donut without priced rows, told apart by the donut id', async () => {
    renderInShell(
      <ChartMessages>
        <CostShareDonut
          titleKey="u5.share.byModel"
          side="model"
          rows={[]}
          totalUsd="0.00"
          testId="u5-chart-model"
        />
        <CostShareDonut
          titleKey="u5.share.byAgent"
          side="agent"
          rows={[]}
          totalUsd="0.00"
          testId="u5-chart-agent"
        />
      </ChartMessages>,
    );
    const model = await kitIn('u5-chart-model-empty');
    const agent = await kitIn('u5-chart-agent-empty');
    expect(titleOf(model)).toBe('나눠 볼 비용이 없습니다.');
    expect(titleOf(agent)).toBe('나눠 볼 비용이 없습니다.');
    expect(descriptionOf(agent)).toBe('비용이 기록되면 모델·에이전트별 몫이 보입니다');
  });

  // U41 (BR414.1): [표로 보기] moved to the daily cost container's head (its toggle on an empty
  // point list is checked in tests/u41-screens-reports-cost/web/cost-containers.test.tsx); the
  // table view of the empty list is still an empty table, no throw (review Minor).
  it('draws the daily line without points as the kit, and its table view stays empty', async () => {
    const { unmount } = renderInShell(
      <ChartMessages>
        <DailyCostLine daily={noDays} />
      </ChartMessages>,
    );
    const kit = await kitIn('u5-daily-empty');
    expect(titleOf(kit)).toBe('이 기간에는 비용이 없습니다');
    expect(descriptionOf(kit)).toBe('기간을 바꾸면 다른 날의 비용을 볼 수 있습니다');
    unmount();
    renderInShell(
      <ChartMessages>
        <DailyTable points={noDays.points} title="날짜별 비용" />
      </ChartMessages>,
    );
    const table = screen.getByTestId('u5-chart-daily-table');
    expect(table).toBeTruthy();
    expect(within(table).getByRole('table', { name: '날짜별 비용' })).toBeTruthy();
  });

  it('uses the English wording in en', async () => {
    renderInShell(
      <ShareBars
        titleKey="u5.share.byModel"
        side="model"
        rows={[]}
        diffUsd="0.00"
        testId="u5-share-model"
      />,
      { lang: 'en' },
    );
    const kit = await kitIn('u5-share-model-empty');
    expect(titleOf(kit)).toBe('There is no cost to break down.');
    expect(descriptionOf(kit)).toBe('Shares by model and agent appear once costs are recorded');
  });

  it('shows the share sentence as the fallback line before the chunk has arrived', () => {
    renderInShell(
      <ShareBars
        titleKey="u5.share.byAgent"
        side="agent"
        rows={[]}
        diffUsd="0.00"
        testId="u5-share-agent"
      />,
    );
    const place = screen.getByTestId('u5-share-agent-empty');
    // Synchronously after the first render of this place in a fresh mount: the line or the kit,
    // and either way today's sentence is there (AC12.1.3).
    expect(place.textContent).toContain('나눠 볼 비용이 없습니다.');
  });
});
