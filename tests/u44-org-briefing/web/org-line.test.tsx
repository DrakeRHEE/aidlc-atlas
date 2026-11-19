// U44 dashboard org line (AC3.8.1, AC3.8.3; BR446.1-BR446.6, BR447.1; NFR1.443, NFR1.444,
// NFR3.441, NFR4.441, NFR6.441, NFR6.442) through the real place and lazy part: the nine states of
// functional-spec 6.2 with their words, [브리핑 보기] and team link; the dataChanged tail; open and
// close with aria-expanded, the card as a region named by its h2 head under the line; one org
// request (opening adds none), one GET a second while generating; no POST after five minutes; a
// failed request leaves the team link only with nothing on the console; a summary with markup is
// text; English words. Made-up answers only.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { DashboardOrgBriefingPlace } from '../../../src/web/u11-briefing/boundary.tsx';
import { SLOT_OWNERS } from '../../../src/web/u3-hierarchy-people/slots.tsx';
import {
  briefingGet,
  briefingSend,
  renderPart,
  view,
} from '../../u33-briefing-thread/web/helpers.tsx';
import type { BriefingState, BriefingView } from '../../../src/shared/contracts/index.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const answer = vi.fn<(path: string) => unknown>();
const posted = vi.fn<(body: unknown) => unknown>();
beforeEach(() => {
  answer.mockReset();
  posted.mockReset();
  vi.mocked(apiGet).mockImplementation(briefingGet(answer) as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(briefingSend(posted) as typeof apiSend);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const org = (overrides: Partial<BriefingState> = {}): BriefingState => ({
  scope: { kind: 'org', label: 'organization' },
  lang: 'ko',
  state: 'ready',
  packHash: 'a'.repeat(64),
  sample: false,
  regenerateAllowed: false,
  ...overrides,
});
const done = (v: Partial<BriefingView> = {}, extra: Partial<BriefingState> = {}) =>
  org({ state: 'done', dataChanged: false, briefing: view(v), ...extra });

const asked = () =>
  vi
    .mocked(apiGet)
    .mock.calls.map((c) => c[0])
    .filter((p) => p.startsWith('/briefings'));

const place = (lang: 'ko' | 'en' = 'ko') => renderPart(<DashboardOrgBriefingPlace />, { lang });

const lineText = async () => (await screen.findByTestId('org-briefing-text')).textContent;

describe('U44 org line states (functional-spec 6.2)', () => {
  it('keeps one line while asked, then offers to make it with both links (sample mode)', async () => {
    let release: (v: unknown) => void = () => undefined;
    answer.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    place();
    const loading = await screen.findByTestId('org-briefing-loading');
    expect(loading.getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByTestId('org-briefing-teams')).toBeNull();
    expect(asked()).toEqual(['/briefings?scope=org&lang=ko']);
    await act(async () => release(org({ sample: true })));
    expect(await lineText()).toBe('조직 브리핑 만들기');
    expect(screen.getByTestId('org-briefing-toggle').textContent).toBe('브리핑 보기');
    expect(screen.getByTestId('org-briefing-teams').textContent).toBe('팀별 브리핑 보기');
  });

  it('shows only the team link when off, and when the request failed with a silent console', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    answer.mockReturnValue(org({ state: 'off', packHash: '' }));
    const first = place();
    expect(await screen.findByTestId('org-briefing-teams')).toBeTruthy();
    expect([
      screen.queryByTestId('org-briefing-text'),
      screen.queryByTestId('org-briefing-toggle'),
    ]).toEqual([null, null]);
    first.unmount();
    answer.mockReturnValue(new ApiClientError('INTERNAL', 500, 'req-1'));
    place();
    const stateOf = () => screen.getByTestId('org-briefing').dataset.state;
    await waitFor(() => expect(stateOf()).toBe('unavailable'));
    expect(screen.queryByTestId('org-briefing-toggle')).toBeNull();
    expect(screen.getByTestId('org-briefing-teams')).toBeTruthy();
    expect(errors).not.toHaveBeenCalled();
  });

  it('says it is being made, asking once a second, and that it failed', async () => {
    answer
      .mockReturnValueOnce(org({ state: 'generating' }))
      .mockReturnValue(org({ state: 'failed', outcome: { code: 'timeout' } }));
    place();
    expect(await lineText()).toBe('조직 브리핑을 만드는 중입니다');
    expect(screen.getByTestId('org-briefing-teams')).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId('org-briefing').dataset.state).toBe('failed'), {
      timeout: 3_000,
    });
    expect(await lineText()).toBe('조직 브리핑을 만들지 못했습니다');
    expect(asked()).toHaveLength(2);
    await act(() => new Promise((resolve) => setTimeout(resolve, 1_300)));
    expect(asked()).toHaveLength(2);
  });

  it('shows the summary with the AI badge and no team link, as text even with markup', async () => {
    const summary = { text: '결정 <b>대기</b> 2건', evidence: [] };
    answer.mockReturnValue(done({ summary }));
    const { container } = place();
    expect(await lineText()).toBe('조직 브리핑: 결정 <b>대기</b> 2건');
    expect(screen.getByTestId('org-briefing-ai').textContent).toBe('AI 생성');
    expect(screen.queryByTestId('org-briefing-teams')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
  });

  it('says the summary was dropped, or that nothing was made with the count, and the data change', async () => {
    answer.mockReturnValue(done({ summary: null }, { dataChanged: true }));
    const first = place();
    expect(await lineText()).toBe(
      '조직 브리핑: 요약 문장이 근거와 맞지 않아 버렸습니다 · 데이터가 바뀌었습니다',
    );
    first.unmount();
    answer.mockReturnValue(done({ summary: null, allDropped: true, droppedCount: 7 }));
    place();
    expect(await lineText()).toBe('조직 브리핑을 만들지 못했습니다 — 버린 문장 7개');
    expect(screen.getByTestId('org-briefing-teams')).toBeTruthy();
  });

  it('speaks English with the shell language', async () => {
    answer.mockReturnValue(org({ sample: true }));
    place('en');
    expect(await lineText()).toBe('Create the organization briefing');
    expect(screen.getByTestId('org-briefing-toggle').textContent).toBe('Show briefing');
    expect(screen.getByTestId('org-briefing-teams').textContent).toBe('See briefings by team');
  });
});

describe('U44 org card under the line (BR446.4, BR446.5, BR447.1)', () => {
  it('opens and closes the card right under the line, a region named by its h2 head', async () => {
    answer.mockReturnValue(org({ sample: true }));
    place();
    const toggle = await screen.findByTestId('org-briefing-toggle');
    const button = toggle.closest('button') ?? toggle;
    expect(button.getAttribute('aria-expanded')).toBe('false');
    const controls = button.getAttribute('aria-controls')!;
    expect(document.getElementById(controls)).toBe(screen.getByTestId('org-briefing-card-place'));
    fireEvent.click(button);
    const region = await screen.findByRole('region', { name: '조직 브리핑' });
    expect(button.getAttribute('aria-expanded')).toBe('true');
    // Requester choice A: the org card head is an h2 (h1 -> h3 broke axe heading-order).
    expect(within(region).getByRole('heading', { level: 2, name: /조직 브리핑/ })).toBeTruthy();
    expect(within(region).getByTestId('briefing-create')).toBeTruthy();
    expect(await within(region).findByTestId('anomaly-slot')).toBeTruthy();
    expect(screen.getByTestId('org-briefing-toggle').textContent).toBe('브리핑 접기');
    fireEvent.click(button);
    expect(screen.queryByRole('region', { name: '조직 브리핑' })).toBeNull();
    expect(asked()).toHaveLength(1);
    expect(SLOT_OWNERS['dashboard.org-briefing']).toBe('u11-briefing');
  });

  it('makes the sample from the open card, the line follows, and POSTs { scope: org }', async () => {
    answer.mockReturnValueOnce(org({ sample: true })).mockReturnValue(done({}, { sample: true }));
    posted.mockReturnValue(done({}, { sample: true }));
    place();
    fireEvent.click(await screen.findByTestId('org-briefing-toggle'));
    fireEvent.click(await screen.findByTestId('briefing-create'));
    await waitFor(() => expect(screen.getByTestId('org-briefing').dataset.state).toBe('summary'));
    expect(posted).toHaveBeenCalledWith({ scope: 'org', lang: 'ko', packHash: 'a'.repeat(64) });
    expect(screen.getByRole('region', { name: '조직 브리핑' })).toBeTruthy();
  });

  // Code review R-01: the head takes the focus right after a send only, not on every reopening.
  it('leaves the focus on the toggle when the card is closed and reopened after a send', async () => {
    answer.mockReturnValueOnce(org({ sample: true })).mockReturnValue(done({}, { sample: true }));
    posted.mockReturnValue(done({}, { sample: true }));
    place();
    const toggle = await screen.findByTestId('org-briefing-toggle');
    const button = toggle.closest('button') ?? toggle;
    fireEvent.click(button);
    fireEvent.click(await screen.findByTestId('briefing-create'));
    const head = await screen.findByTestId('briefing-head');
    await waitFor(() => expect(document.activeElement).toBe(head));
    button.focus();
    fireEvent.click(button);
    expect(screen.queryByTestId('briefing-head')).toBeNull();
    fireEvent.click(button);
    expect(await screen.findByTestId('briefing-head')).toBeTruthy();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(document.activeElement).toBe(button);
  });

  it('never POSTs on its own, also five minutes later', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    answer.mockReturnValue(org());
    place();
    await screen.findByTestId('org-briefing-toggle');
    await act(async () => {
      vi.advanceTimersByTime(5 * 60_000);
    });
    expect(posted).not.toHaveBeenCalled();
    expect(asked()).toHaveLength(1);
  });
});
