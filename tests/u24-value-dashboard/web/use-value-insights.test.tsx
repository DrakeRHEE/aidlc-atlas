// U24 request hook (BR227.1; NFR1.242; performance-design.md "요청·캐시"): one organization
// request shared by every part of a visit, a new request after the baseline invalidation, a
// retry after a failure, a new request when the shell's dataVersion changes, an answer that
// left before the invalidation never written back (generation), the next-tick removal that
// survives a StrictMode-style remount, 404 as notFound, and the baseline requests. The shell
// context is replaced by a controllable dataVersion; the api client by test answers.
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Envelope, ValueInsightsData } from '../../../src/shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import {
  fetchBaseline,
  insightsCacheKey,
  invalidateValueInsights,
  resetValueInsightsCache,
  saveBaseline,
  useValueInsights,
  valueInsightsCacheSize,
} from '../../../src/web/u10-value-insights/use-value-insights.ts';
import { insights, SAVED_BASELINE } from '../fixtures.ts';

const shell = vi.hoisted(() => ({ dataVersion: 0 }));

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});
vi.mock('../../../src/web/app-shell/shell-context.tsx', () => ({
  useShell: () => ({ dataVersion: shell.dataVersion }),
}));

const envelope = <T,>(data: T): Envelope<T> => ({
  data,
  meta: {
    dataMode: 'demo',
    snapshotId: 'snap-u24',
    readAt: '2026-11-10T00:00:00.000Z',
    partial: false,
    failedSources: [],
  },
});

/** An answer whose completedUnits tells the requests apart. */
const answer = (units: number): ValueInsightsData => insights({ scale: { completedUnits: units } });

let units = 0;
const calls = (): string[] => vi.mocked(apiGet).mock.calls.map(([path]) => path);

beforeEach(() => {
  resetValueInsightsCache();
  shell.dataVersion = 0;
  units = 0;
  vi.mocked(apiGet).mockReset();
  vi.mocked(apiGet).mockImplementation((async () => {
    units += 1;
    return envelope(answer(units));
  }) as unknown as typeof apiGet);
});

afterEach(() => cleanup());

function Probe({ id, intentKey = null }: { id: string; intentKey?: string | null }) {
  const state = useValueInsights(intentKey);
  const text =
    state.status === 'loaded'
      ? `loaded:${state.data.scale.completedUnits}`
      : state.status === 'error'
        ? `error:${state.notFound}`
        : 'loading';
  return <span data-testid={id}>{text}</span>;
}

const text = (id: string) => screen.getByTestId(id).textContent;
const nextTick = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

describe('useValueInsights cache (NFR1.242)', () => {
  it('asks for the organization once however many parts of the visit read it', async () => {
    render(
      <>
        {['lead', 'assurance', 'savings', 'scale'].map((id) => (
          <Probe key={id} id={id} />
        ))}
      </>,
    );
    await waitFor(() => expect(text('scale')).toBe('loaded:1'));
    expect(['lead', 'assurance', 'savings'].map(text)).toEqual([
      'loaded:1',
      'loaded:1',
      'loaded:1',
    ]);
    expect(calls()).toEqual(['/value/insights']);
  });

  it('asks again after the baseline invalidation, mounted parts at once (save then revisit)', async () => {
    const view = render(<Probe id="a" />);
    await waitFor(() => expect(text('a')).toBe('loaded:1'));
    act(() => invalidateValueInsights());
    await waitFor(() => expect(text('a')).toBe('loaded:2'));
    view.unmount();
    render(<Probe id="b" />);
    // The revisit within the same tick reads the new answer without a third request.
    expect(text('b')).toBe('loaded:2');
    expect(calls()).toHaveLength(2);
  });

  it('keeps no failure, so the next visit asks again (retry)', async () => {
    vi.mocked(apiGet).mockRejectedValueOnce(new ApiClientError('READ_IN_PROGRESS', 409, 'r-1'));
    const view = render(<Probe id="a" />);
    await waitFor(() => expect(text('a')).toBe('error:false'));
    expect(valueInsightsCacheSize()).toBe(0);
    view.unmount();
    render(<Probe id="b" />);
    await waitFor(() => expect(text('b')).toBe('loaded:1'));
    expect(calls()).toHaveLength(2);
  });

  it('asks again when the shell dataVersion changes (source switch, re-read)', async () => {
    const view = render(<Probe id="a" />);
    await waitFor(() => expect(text('a')).toBe('loaded:1'));
    shell.dataVersion = 1;
    view.rerender(<Probe id="a" />);
    // No stale number while the new version loads.
    expect(text('a')).toBe('loading');
    await waitFor(() => expect(text('a')).toBe('loaded:2'));
    expect(insightsCacheKey(null, 1)).toBe('org#1');
    expect(insightsCacheKey('k/1', 3)).toBe('intent:k/1#3');
  });

  it('never writes back an answer that left before the invalidation (generation)', async () => {
    let releaseOld: (value: Envelope<ValueInsightsData>) => void = () => undefined;
    vi.mocked(apiGet).mockImplementationOnce(
      (() =>
        new Promise((resolve) => {
          releaseOld = resolve;
        })) as unknown as typeof apiGet,
    );
    render(<Probe id="a" />);
    expect(text('a')).toBe('loading');
    act(() => invalidateValueInsights());
    await waitFor(() => expect(text('a')).toBe('loaded:1'));
    await act(async () => releaseOld(envelope(answer(99))));
    expect(text('a')).toBe('loaded:1');
    // A new part of the same visit reads the new answer from the cache.
    render(<Probe id="b" />);
    expect(text('b')).toBe('loaded:1');
  });

  it('removes an unused entry on the next tick, but a same-tick remount keeps it', async () => {
    const first = render(<Probe id="a" />);
    await waitFor(() => expect(text('a')).toBe('loaded:1'));
    first.unmount();
    render(<Probe id="b" />);
    expect(text('b')).toBe('loaded:1');
    expect(calls()).toHaveLength(1);
    cleanup();
    expect(valueInsightsCacheSize()).toBe(1);
    await nextTick();
    expect(valueInsightsCacheSize()).toBe(0);
  });

  it('keeps a running request when its part leaves, and drops it once it settles unused', async () => {
    let release: (value: Envelope<ValueInsightsData>) => void = () => undefined;
    vi.mocked(apiGet).mockImplementationOnce(
      (() =>
        new Promise((resolve) => {
          release = resolve;
        })) as unknown as typeof apiGet,
    );
    const view = render(<Probe id="a" />);
    view.unmount();
    await nextTick();
    expect(valueInsightsCacheSize()).toBe(1);
    await act(async () => release(envelope(answer(5))));
    await nextTick();
    expect(valueInsightsCacheSize()).toBe(0);
  });

  it('reads one intent with its key in the query and reports an unknown key as notFound', async () => {
    vi.mocked(apiGet).mockRejectedValueOnce(new ApiClientError('NOT_FOUND', 404, 'r-404'));
    render(<Probe id="a" intentKey="github.com/demo/x/default/261001-a b" />);
    await waitFor(() => expect(text('a')).toBe('error:true'));
    expect(calls()).toEqual([
      `/value/insights?intentKey=${encodeURIComponent('github.com/demo/x/default/261001-a b')}`,
    ]);
  });
});

describe('baseline requests (C41)', () => {
  it('reads and saves the baseline through the enveloped answers', async () => {
    vi.mocked(apiGet).mockResolvedValueOnce(envelope(SAVED_BASELINE) as never);
    expect(await fetchBaseline()).toEqual(SAVED_BASELINE);
    vi.mocked(apiSend).mockResolvedValueOnce(envelope(SAVED_BASELINE) as never);
    const request = { hourlyRate: 120, currency: 'USD', hoursPerTopFr: 16 } as const;
    expect(await saveBaseline(request)).toEqual(SAVED_BASELINE);
    expect(vi.mocked(apiSend).mock.calls[0]).toEqual(['PUT', '/value/baseline', request]);
    vi.mocked(apiSend).mockResolvedValueOnce(null);
    await expect(saveBaseline(request)).rejects.toMatchObject({ code: 'INTERNAL' });
  });
});
