// U30 LazyPlace (BR303.1, NFR2.302, security-design.md S5): while the chunk loads the place says
// so (aria-live polite, the caller's test id); the loaded component gets the props as they are;
// a chunk that fails shows the caller's failure text and [retry], and [retry] makes a new lazy
// component that loads again; a drawing failure logs the caller's name and the error name only;
// two places fail on their own; the U5 and U8 places pass their own ko / en message keys.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { LazyPlace } from '../../../src/web/app-shell/LazyPlace.tsx';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations, type Lang } from '../../../src/web/app-shell/registry.ts';
import { LazyCostCharts } from '../../../src/web/u5-cost/LazyCostCharts.tsx';
import { ReportChartsSlot } from '../../../src/web/u8-reports-analytics/ReportChartsSlot.tsx';

const SECRET = 'U30-SECRET-SAMPLE';
const TEXTS = { loading: 'loading-text', failed: 'failed-text', retry: 'retry-text' };
const IDS = { loading: 'place-loading', failed: 'place-failed' };

interface StubProps {
  readonly label: string;
  readonly count: number;
}
function Stub({ label, count }: StubProps) {
  return (
    <div data-testid="stub">
      {label}:{count}
    </div>
  );
}
function Throws(): ReactElement {
  throw new Error(SECRET);
}

let errorSpy: MockInstance;
beforeEach(() => {
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const errorText = () => errorSpy.mock.calls.flat().map(String).join(' ');

describe('U30 LazyPlace', () => {
  // The loading Box carries aria-live="polite" as the U13 twins did; Cloudscape Box forwards
  // only id, className and data-* attributes, so - as before U30 - the attribute does not reach
  // the DOM (code-summary.md, finding F-1). This test checks what the place really draws.
  it('says it is loading with its test id and then passes the props on', async () => {
    let finish!: () => void;
    const load = () =>
      new Promise<{ default: typeof Stub }>((resolve) => {
        finish = () => resolve({ default: Stub });
      });
    render(
      <LazyPlace
        load={load}
        texts={TEXTS}
        testIds={IDS}
        errorLog="u13-charts-failed"
        props={{ label: 'cost', count: 3 }}
      />,
    );
    const loading = await screen.findByTestId('place-loading');
    expect(loading.textContent).toBe('loading-text');
    expect(screen.queryByTestId('stub')).toBeNull();
    finish();
    expect((await screen.findByTestId('stub')).textContent).toBe('cost:3');
    expect(screen.queryByTestId('place-loading')).toBeNull();
  });

  it('shows the failure text and [retry] for a failed chunk; [retry] loads a new one', async () => {
    const user = userEvent.setup();
    const load = vi
      .fn<() => Promise<{ default: typeof Stub }>>()
      .mockRejectedValueOnce(new Error('chunk'))
      .mockResolvedValue({ default: Stub });
    render(
      <LazyPlace
        load={load}
        texts={TEXTS}
        testIds={IDS}
        errorLog="u13-charts-failed"
        props={{ label: 'again', count: 1 }}
      />,
    );
    expect((await screen.findByTestId('place-failed')).textContent).toBe('failed-text');
    expect(errorSpy.mock.calls.some((c) => c[0] === 'u13-charts-failed')).toBe(true);
    await user.click(screen.getByRole('button', { name: 'retry-text' }));
    expect((await screen.findByTestId('stub')).textContent).toBe('again:1');
    expect(load).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('place-failed')).toBeNull();
  });

  it('logs the place name and the error name only for a drawing failure (S5)', async () => {
    render(
      <LazyPlace
        load={() => Promise.resolve({ default: Throws })}
        texts={TEXTS}
        testIds={IDS}
        errorLog="u13-charts-failed"
        props={{}}
      />,
    );
    expect(await screen.findByTestId('place-failed')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'retry-text' })).toBeTruthy();
    const ours = errorSpy.mock.calls.filter((c) => c[0] === 'u13-charts-failed');
    expect(ours).toEqual([['u13-charts-failed', 'Error']]);
    // React's own development report of the caught error is not this place's log line; the
    // place's line carries no content of the error.
    expect(ours.flat().join(' ')).not.toContain(SECRET);
  });

  it('keeps a failure to its own place: the other place still draws', async () => {
    render(
      <>
        <LazyPlace
          load={(): Promise<{ default: typeof Stub }> => Promise.reject(new Error('chunk'))}
          texts={TEXTS}
          testIds={{ loading: 'a-loading', failed: 'a-failed' }}
          errorLog="u13-charts-failed"
          props={{ label: 'a', count: 0 }}
        />
        <LazyPlace
          load={() => Promise.resolve({ default: Stub })}
          texts={TEXTS}
          testIds={{ loading: 'b-loading', failed: 'b-failed' }}
          errorLog="u13-charts-failed"
          props={{ label: 'b', count: 2 }}
        />
      </>,
    );
    expect(await screen.findByTestId('a-failed')).toBeTruthy();
    expect((await screen.findByTestId('stub')).textContent).toBe('b:2');
    expect(screen.queryByTestId('b-failed')).toBeNull();
  });

  it.each<[Lang, string, string, string]>([
    ['ko', '불러오지 못함', '다시 시도', '불러오지 못했습니다. 다시 시도해 주세요.'],
    ['en', 'Could not load', 'Try again', 'Could not load. Please try again.'],
  ])(
    'the U5 and U8 places pass their own %s message keys and test ids',
    async (lang, u5Failed, retry, u8Failed) => {
      const failing = () => Promise.reject(new Error('chunk'));
      render(
        <CatalogContext.Provider value={buildCatalog(loadRegistrations(), lang)}>
          {/* U41: the cost charts are three places; the model place keeps the checks. */}
          <LazyCostCharts
            view="model"
            summary={{} as never}
            level="org"
            period={{ from: null, to: null }}
            load={failing as never}
          />
          <ReportChartsSlot
            period={{ from: '2026-11-01', to: '2026-11-07' }}
            timeZone="UTC"
            load={failing as never}
          />
        </CatalogContext.Provider>,
      );
      expect((await screen.findByTestId('u5-chart-model-chunk-failed')).textContent).toBe(u5Failed);
      expect((await screen.findByTestId('u8-charts-failed')).textContent).toBe(u8Failed);
      expect(screen.getAllByRole('button', { name: retry })).toHaveLength(2);
      expect(errorText()).toContain('u13-charts-failed');
    },
  );

  it('shows the U5 and U8 loading texts with their test ids while the chunk loads', async () => {
    const pending = () => new Promise<never>(() => undefined);
    render(
      <CatalogContext.Provider value={buildCatalog(loadRegistrations(), 'ko')}>
        <LazyCostCharts
          view="model"
          summary={{} as never}
          level="org"
          period={{ from: null, to: null }}
          load={pending as never}
        />
        <ReportChartsSlot
          period={{ from: '2026-11-01', to: '2026-11-07' }}
          timeZone="UTC"
          load={pending as never}
        />
      </CatalogContext.Provider>,
    );
    expect((await screen.findByTestId('u5-chart-model-chunk-loading')).textContent).toBe(
      '차트를 불러오는 중…',
    );
    expect((await screen.findByTestId('u8-charts-loading')).textContent).toBe('불러오는 중…');
  });
});
