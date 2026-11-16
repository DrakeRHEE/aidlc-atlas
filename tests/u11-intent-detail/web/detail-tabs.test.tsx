// U11 intent detail tabs (BR84.1-BR84.4, NFR1.15, NFR2.11; AC5.1.1, AC5.1.3): a tab change
// writes ?tab= in place (replace, focus dropped), a reload opens the same tab, ?event= opens the
// decisions tab, choosing a stage or opening an output keeps the tab, the trace tab is absent
// while no unit fills its slot, the four C5 requests go once whatever the tabs, a slot shows
// the same value after tab changes, and an unknown or <script> tab value opens the summary.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StageOutputFile } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { row } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import {
  CLONE_KIM,
  fixture,
  makeU4Fake,
  timelineOf,
  type FakeU4,
} from '../../u4-decisions-time/web/helpers.ts';
import { makeU5Fake, u5Handlers } from '../../u5-cost/web/helpers.ts';
import { costSummary, openTab } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const RECORD = 'aidlc/spaces/default/intents/260501-sample';
const OUTPUT: StageOutputFile = {
  stage: 'requirements-analysis',
  unit: null,
  name: 'requirements.md',
  path: `${RECORD}/inception/requirements-analysis/requirements.md`,
};

let u4: FakeU4;
let key = '';

async function setUp() {
  const t = await timelineOf({
    audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') },
    checklist: [
      row('intent-capture', 'x', 'ideation'),
      row('scope-definition', 'x', 'ideation'),
      row('requirements-analysis', 'x', 'inception'),
      row('user-stories', '-', 'inception'),
    ],
    stageOutputs: [OUTPUT],
  });
  key = t.intentKey;
  u4 = makeU4Fake([t]);
  u4.contents.set(OUTPUT.path, { path: OUTPUT.path, text: 'plain', truncated: false, size: 5 });
  const u5 = makeU5Fake();
  u5.summary = () => ({
    data: costSummary({ key }),
    meta: {
      dataMode: 'demo',
      snapshotId: 's',
      readAt: '2026-05-10T00:00:00.000Z',
      partial: false,
      failedSources: [],
      timeZone: 'Asia/Seoul',
      brokenCostFields: 0,
      nonMonotonicCostStages: 0,
    },
  });
  const handlers = u5Handlers(u5, makeFake(), u4);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  return t;
}

const detailUrl = (query = '') => `/intents/${encodeURIComponent(key)}${query}`;
const tabParam = () => new URLSearchParams(window.location.search).get('tab');
const selected = () => screen.getByRole('tab', { selected: true }).textContent;

async function open(query = '') {
  renderApp(detailUrl(query));
  await screen.findByTestId('u4-tabs');
}

beforeEach(async () => {
  await setUp();
});

describe('intent detail tabs (BR84.1)', () => {
  it('writes the tab into the address in place and drops ?focus= (AC5.1.1)', async () => {
    await open('?tab=decisions&focus=first-A');
    const entries = window.history.length;
    await openTab('타임라인');
    expect(tabParam()).toBe('timeline');
    expect(new URLSearchParams(window.location.search).get('focus')).toBeNull();
    expect(window.history.length).toBe(entries);
    expect(await screen.findByTestId('u4-timeline')).toBeTruthy();
  });

  it('opens the same tab again after a reload of the address', async () => {
    await open('?tab=outputs');
    expect(selected()).toBe('산출물');
    expect(screen.getByTestId('u4-outputs')).toBeTruthy();
    renderApp(window.location.pathname + window.location.search);
    await waitFor(() => expect(screen.getAllByTestId('u4-outputs')).toHaveLength(2));
  });

  it('opens the decisions tab for ?event= without a tab (dashboard and search links)', async () => {
    const t = await setUp();
    const approval = t.events.find((e) => e.letter === 'A')!;
    await open(`?event=${encodeURIComponent(approval.eventId)}`);
    expect(selected()).toBe('의사결정');
    const target = await waitFor(() => {
      const found = screen
        .getAllByTestId('u4-feed-row')
        .find((r) => r.getAttribute('data-event-id') === approval.eventId);
      if (!found) throw new Error('not yet');
      return found;
    });
    expect(target).toBeTruthy();
  });

  it('keeps the tab when a stage is chosen on the Gantt and when an output is opened (BR84.4)', async () => {
    await open('?tab=timeline');
    // U40 (NFR9.403): the bars come with the lazy gantt body.
    const bar = (await screen.findAllByTestId('u4-gantt-bar', {}, { timeout: 4000 })).find(
      (b) => b.getAttribute('data-stage') === 'scope-definition',
    )!;
    fireEvent.click(bar);
    await waitFor(() => expect(window.location.search).toContain('stage=scope-definition'));
    expect(tabParam()).toBe('timeline');
    await openTab('산출물');
    expect(screen.getByTestId('u4-selection-note').textContent).toContain('scope-definition');
    fireEvent.click(screen.getByTestId('u4-selection-clear'));
    await waitFor(() => expect(screen.queryByTestId('u4-selection-note')).toBeNull());
    fireEvent.click(within(screen.getByTestId('u4-outputs')).getByTestId('u4-output-open'));
    await screen.findByTestId('u4-output-panel');
    expect(tabParam()).toBe('outputs');
    expect(new URLSearchParams(window.location.search).get('output')).toBe(OUTPUT.path);
  });

  it('draws four tabs while no unit fills the trace slot, and ?tab=trace opens the summary', async () => {
    // U9 fills the trace slot now: the test app leaves U9's registration out (same condition).
    window.history.pushState(null, '', detailUrl('?tab=trace'));
    render(<App registrations={loadRegistrations().filter((r) => r.unit !== 'u9-traceability')} />);
    await screen.findByTestId('u4-tabs');
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      '요약',
      '타임라인',
      '의사결정',
      '산출물',
    ]);
    expect(selected()).toBe('요약');
  });

  it('sends each of the four C5 requests once, however often the tab changes (NFR1.15)', async () => {
    await open();
    for (const name of ['타임라인', '의사결정', '산출물', '요약', '의사결정']) await openTab(name);
    const base = `/intents/${encodeURIComponent(key)}`;
    for (const path of [base, `${base}/stages`, `${base}/events`, `${base}/outputs`]) {
      expect(
        u4.gets.filter((g) => g === path),
        path,
      ).toHaveLength(1);
    }
  });

  it('shows the same slot value after the tabs change (AC5.1.3)', async () => {
    await open();
    const first = (await screen.findByTestId('u5-slot-intent-detail-value')).textContent;
    expect(first).toBe('$4.76* (추정치)');
    await openTab('타임라인');
    await openTab('요약');
    expect((await screen.findByTestId('u5-slot-intent-detail-value')).textContent).toBe(first);
  });

  it('opens the summary for an unknown or <script> tab value, as text only (NFR2.11)', async () => {
    await open(`?tab=${encodeURIComponent('<script>alert(1)</script>')}&focus=nope`);
    expect(selected()).toBe('요약');
    expect(document.querySelector('script')).toBeNull();
    expect(screen.getByTestId('u4-summary')).toBeTruthy();
  });
});
