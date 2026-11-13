// U32 dashboard count line (AC1.2.3; BR326.1; reliability-design.md R8; observability-design.md
// O4): the count with the high number and the partial note, zero and unreadable worded apart,
// a failure that stays in the line while the places around it are drawn, and a console error of
// two arguments on failure (none on an aborted request). Made-up answers only.
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiAbortedError, ApiClientError, apiGet } from '../../../src/web/api/client.ts';
import { DashboardAnomaliesPlace } from '../../../src/web/u11-briefing/boundary.tsx';
import { anomaly, anomalyGet, list, renderPart } from './helpers.tsx';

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

const count = (lang: 'ko' | 'en' = 'ko') =>
  renderPart(
    <div>
      <div data-testid="u10-lead">lead</div>
      <DashboardAnomaliesPlace />
      <div data-testid="hero">hero</div>
    </div>,
    { lang },
  );

describe('U32 dashboard count (BR326.1)', () => {
  it('shows the count and the high number, the partial note and the team-list link', async () => {
    answer.mockReturnValue(
      list([anomaly(1, { severity: 'high' }), anomaly(2), anomaly(3)], {
        scope: { kind: 'org' },
        readState: 'partial',
        total: 12,
        counts: { high: 4, medium: 6, low: 2 },
      }),
    );
    count();
    const text = await screen.findByText('특이점 12건 · 높음 4 · 일부 읽지 못함');
    expect(text.dataset.state).toBe('partial');
    expect(vi.mocked(apiGet).mock.calls.map((c) => c[0])).toContain('/anomalies');
    expect(screen.getByRole('link', { name: '팀 목록 보기' }).getAttribute('href')).toBe(
      '/explore',
    );
  });

  it('words zero and unreadable apart, in ko and en (AC1.2.3)', async () => {
    answer.mockReturnValue(list([], { scope: { kind: 'org' } }));
    const view = count();
    // Waits for the answer's words (the loading line carries the same test id).
    expect((await screen.findByText('특이점 0건')).dataset.state).toBe('complete');
    view.unmount();
    answer.mockReturnValue(list([], { scope: { kind: 'org' }, readState: 'unreadable' }));
    count('en');
    expect((await screen.findByText('Anomalies: could not read')).dataset.state).toBe('unreadable');
  });

  it('keeps a failure in the line while the lead and hero stay, and retries (R8)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    answer
      .mockReturnValueOnce(new ApiClientError('TIMEOUT', null, null))
      .mockReturnValueOnce(list([anomaly(1)], { scope: { kind: 'org' } }));
    count();
    expect(await screen.findByTestId('anomaly-count-failed')).toBeTruthy();
    expect(screen.getByTestId('u10-lead').textContent).toBe('lead');
    expect(screen.getByTestId('hero').textContent).toBe('hero');
    fireEvent.click(screen.getByTestId('anomaly-count-retry'));
    expect((await screen.findByText('특이점 1건 · 높음 0')).dataset.state).toBe('complete');
  });

  it('logs a failure with two arguments and an aborted request not at all (O4)', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    answer.mockReturnValueOnce(new ApiAbortedError());
    const view = count();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(error).not.toHaveBeenCalled();
    expect(screen.getByTestId('anomaly-count-text').textContent).toBe('특이점 불러오는 중');
    view.unmount();
    answer.mockReturnValueOnce(new ApiClientError('INTERNAL', 500, 'req-9'));
    count();
    await screen.findByTestId('anomaly-count-failed');
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0]).toEqual(['u11-anomalies-failed', 'ApiClientError']);
  });
});
