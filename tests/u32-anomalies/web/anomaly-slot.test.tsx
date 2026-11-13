// U32 anomaly place of the team detail and the summary tab (AC1.3.1, AC1.3.3, AC1.4.6, AC1.1.4,
// AC1.1.6; BR326.1-BR326.3; reliability-design.md R7; security-design.md S10 in part): loading,
// a list of five lines with show all / show less keeping the focus, zero found with the positive
// empty state and the enable link, partial with the read-issue link, unreadable and a failed
// request each with a retry inside the place, the truncation note, no decision button, unknown
// values drawn neutral, and record text drawn as text. Made-up answers only.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet } from '../../../src/web/api/client.ts';
import { LazyPlace } from '../../../src/web/app-shell/LazyPlace.tsx';
import {
  IntentBriefingPlace,
  SpaceBriefingPlace,
  type BriefingPartProps,
} from '../../../src/web/u11-briefing/boundary.tsx';
import { anomaly, anomalyGet, INTENT, list, renderPart, SPACE } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

const answer = vi.fn<(path: string) => unknown>();
beforeEach(() => {
  answer.mockReset();
  vi.mocked(apiGet).mockImplementation(anomalyGet(answer) as typeof apiGet);
});
afterEach(() => vi.restoreAllMocks());

/** The anomaly paths asked for (the shell's own requests left out). */
const asked = () =>
  vi
    .mocked(apiGet)
    .mock.calls.map((c) => c[0])
    .filter((p) => p.startsWith('/anomalies'));

const space = () =>
  renderPart(<SpaceBriefingPlace slotId="space-detail.briefing" context={{ spaceKey: SPACE }} />);

describe('U32 anomaly place (BR326.1, BR326.2)', () => {
  it('shows still loading rows, then five lines with show all and show less (focus stays)', async () => {
    let release: (v: unknown) => void = () => undefined;
    answer.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    space();
    expect(await screen.findByTestId('anomaly-loading')).toBeTruthy();
    expect(screen.getAllByTestId('skeleton')).toHaveLength(3);
    await act(async () => release(list(Array.from({ length: 7 }, (_, i) => anomaly(i)))));
    expect(await screen.findAllByTestId('anomaly-row')).toHaveLength(5);
    expect(asked()[0]).toBe(`/anomalies?spaceKey=${encodeURIComponent(SPACE)}`);
    const more = screen.getByTestId('anomaly-more');
    expect(more.textContent).toBe('모두 보기(7)');
    expect(more.getAttribute('aria-expanded')).toBe('false');
    more.focus();
    fireEvent.click(more);
    expect(screen.getAllByTestId('anomaly-row')).toHaveLength(7);
    expect(more.textContent).toBe('접기');
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(more);
    expect(screen.getByTestId('anomaly-enable-link').getAttribute('href')).toBe(
      '/settings#briefing',
    );
  });

  it('shows the positive empty state and the enable link at zero (AC1.3.1, AC1.3.3, AC1.1.6)', async () => {
    answer.mockReturnValue(list([]));
    renderPart(
      <IntentBriefingPlace slotId="intent-summary.briefing" context={{ intentKey: INTENT }} />,
    );
    const empty = await screen.findByTestId('anomaly-empty');
    await waitFor(() =>
      expect(within(empty).getByTestId('empty-state').dataset.positive).toBe('true'),
    );
    expect(within(empty).getByTestId('empty-state-title').textContent).toBe('특이점 없음');
    expect(screen.getByTestId('anomaly-enable-link').textContent).toBe('브리핑을 켜려면 설정');
    expect(asked()[0]).toBe(`/anomalies?intentKey=${encodeURIComponent(INTENT)}`);
  });

  it('puts the read-issue line on top of a partial list', async () => {
    answer.mockReturnValue(list([anomaly(1)], { readState: 'partial' }));
    space();
    const partial = await screen.findByTestId('anomaly-partial');
    expect(partial.textContent).toContain('일부 출처를 읽지 못함');
    expect(within(partial).getByRole('link').getAttribute('href')).toBe('/settings');
    expect(screen.getAllByTestId('anomaly-row')).toHaveLength(1);
  });

  it('tells unreadable from zero and retries in place (AC1.2.3)', async () => {
    answer
      .mockReturnValueOnce(list([], { readState: 'unreadable' }))
      .mockReturnValueOnce(list([anomaly(1)]));
    space();
    expect((await screen.findByTestId('anomaly-unreadable')).textContent).toBe(
      '특이점을 읽지 못함',
    );
    expect(screen.queryByTestId('anomaly-empty')).toBeNull();
    fireEvent.click(screen.getByTestId('anomaly-unreadable-retry'));
    expect(await screen.findAllByTestId('anomaly-row')).toHaveLength(1);
  });

  it('keeps a failed request inside the place with a retry, logging the name only (R7)', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    answer
      .mockReturnValueOnce(new ApiClientError('INTERNAL', 500, 'req-1'))
      .mockReturnValueOnce(list([anomaly(2)]));
    space();
    expect((await screen.findByTestId('anomaly-failed')).textContent).toBe(
      '특이점을 불러오지 못했습니다.',
    );
    expect(error).toHaveBeenCalledWith('u11-anomalies-failed', 'ApiClientError');
    expect(document.querySelector('[class*="awsui_flashbar"]')).toBeNull();
    fireEvent.click(screen.getByTestId('anomaly-failed-retry'));
    expect(await screen.findAllByTestId('anomaly-row')).toHaveLength(1);
  });

  it('shows the place failure of a chunk that did not load, and draws after retry (R7)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let tries = 0;
    const Part = (p: BriefingPartProps) => (
      <div data-testid="chunk-part">{p.scope ? 'x' : 'org'}</div>
    );
    const load = (): Promise<{ default: ComponentType<BriefingPartProps> }> =>
      tries++ === 0 ? Promise.reject(new Error('chunk')) : Promise.resolve({ default: Part });
    renderPart(
      <LazyPlace<BriefingPartProps>
        load={load}
        texts={{
          loading: '불러오는 중',
          failed: '특이점을 불러오지 못했습니다.',
          retry: '다시 시도',
        }}
        testIds={{ loading: 'anomaly-place-loading', failed: 'anomaly-place-failed' }}
        errorLog="u11-anomalies-place-failed"
        props={{ scope: null }}
      />,
    );
    expect(await screen.findByTestId('anomaly-place-failed')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect((await screen.findByTestId('chunk-part')).textContent).toBe('org');
  });

  it('ends an opened, cut list with the truncation note', async () => {
    answer.mockReturnValue(
      list(
        Array.from({ length: 500 }, (_, i) => anomaly(i)),
        { total: 900 },
      ),
    );
    space();
    fireEvent.click(await screen.findByTestId('anomaly-more'));
    expect(screen.getByTestId('anomaly-truncated').textContent).toBe(
      '전체 900건 가운데 높은 순으로 500건만 보입니다',
    );
  });

  it('draws no decision button, unknown values neutral and record text as text (AC1.4.6, S10)', async () => {
    answer.mockReturnValue(
      list([
        anomaly(1, {
          kind: 'decision-pending',
          target: { kind: 'space', key: SPACE, label: '<b>굵게</b> [링크](x)' },
          detailPath: '//evil.example',
        }),
        anomaly(2, { kind: 'future-kind' as never, severity: 'urgent' as never }),
      ]),
    );
    space();
    const rows = await screen.findAllByTestId('anomaly-row');
    expect(within(rows[0]!).queryByRole('button')).toBeNull();
    expect(within(rows[0]!).getByTestId('anomaly-target').textContent).toBe(
      '<b>굵게</b> [링크](x)',
    );
    expect(rows[0]!.querySelector('b')).toBeNull();
    expect(within(rows[0]!).queryByTestId('anomaly-link')).toBeNull();
    expect(within(rows[1]!).getByTestId('anomaly-kind').textContent).toBe('future-kind');
    expect(within(rows[1]!).getByTestId('anomaly-severity').dataset.known).toBe('false');
    expect(within(rows[1]!).getByTestId('anomaly-severity').textContent).toBe('urgent');
    expect(within(rows[1]!).getByTestId('anomaly-link').getAttribute('href')).toContain(
      '/intents/',
    );
    expect(within(rows[1]!).getByTestId('anomaly-evidence').textContent).toBe('머문 기간 4일');
  });
});
