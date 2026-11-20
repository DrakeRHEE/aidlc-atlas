// U45 the report's org briefing section through the real place and lazy part (AC13.1.1, AC13.1.2;
// BR451.1, BR451.2, BR451.5, BR452.1; NFR1.454, NFR2.453, NFR2.454, NFR6.451; performance-design.md
// PD-2, PD-3; reliability-design.md RD-1; security-design.md SD-5, SD-7): the seven states and their
// one line, evidence ids as text, no button, the h2 head, markup as text; one org GET, then one a
// second only while generating and never a loading line meanwhile; the section handed up once per
// change of what it says (the time zone too, a new snapshot not); null when the place goes away and
// no timer left; a new place hands only its own; a language switch hands the new language at once;
// nothing on the console or in Storage and no request but the org GET. Made-up answers only.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { act, render, screen, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  BriefingState,
  BriefingView,
  ReportExportSection,
} from '../../../src/shared/contracts/index.ts';
import { ApiClientError, apiGet } from '../../../src/web/api/client.ts';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import { ReportOrgBriefingPlace } from '../../../src/web/u11-briefing/boundary.tsx';
import { briefingGet, sentence, view } from '../../u33-briefing-thread/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});
// The shell's snapshot number and language as the test sets them (the rest is the real shell).
const shell = vi.hoisted(() => ({ dataVersion: 0, lang: null as 'ko' | 'en' | null }));
vi.mock('../../../src/web/app-shell/shell-context.tsx', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../src/web/app-shell/shell-context.tsx')>();
  return {
    ...actual,
    useShell: () => {
      const real = actual.useShell();
      return { ...real, dataVersion: shell.dataVersion, lang: shell.lang ?? real.lang };
    },
  };
});

const answer = vi.fn<(path: string) => unknown>();
const onSection = vi.fn<(s: ReportExportSection | null) => void>();
beforeEach(() => {
  shell.dataVersion = 0;
  shell.lang = null;
  answer.mockReset();
  onSection.mockReset();
  vi.mocked(apiGet).mockImplementation(briefingGet(answer) as typeof apiGet);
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

/** The place inside the app's providers, with a redraw of the same tree. */
function mount(props: { zone?: string; placeKey?: string } = {}) {
  const registrations = loadRegistrations();
  const tree = (zone: string, placeKey: string): ReactElement => (
    <I18nProvider locale="ko" messages={[koMessages, enMessages]}>
      <CatalogContext.Provider value={buildCatalog(registrations, 'ko')}>
        <ShellProvider registrations={registrations} lang="ko" onLangChange={() => undefined}>
          <ReportOrgBriefingPlace
            key={placeKey}
            slotId="reports.org-briefing"
            context={{ timeZone: zone }}
            onSection={onSection}
          />
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>
  );
  const result = render(tree(props.zone ?? 'Asia/Seoul', props.placeKey ?? 'a'));
  return {
    ...result,
    redraw: (zone = props.zone ?? 'Asia/Seoul', placeKey = props.placeKey ?? 'a') =>
      result.rerender(tree(zone, placeKey)),
  };
}

const asked = () =>
  vi
    .mocked(apiGet)
    .mock.calls.map((c) => c[0])
    .filter((p) => !p.startsWith('/status') && !p.startsWith('/settings'));
const stateOf = () => screen.queryByTestId('u11-report-briefing')?.dataset.state;
/** Lets the lazy part and the answers settle (setImmediate stays real under the fake timers). */
async function settleUntil(check: () => boolean): Promise<void> {
  for (let i = 0; i < 400 && !check(); i += 1) {
    await act(() => new Promise<void>((resolve) => setImmediate(resolve)));
  }
  expect(check()).toBe(true);
}
const until = (state: string) => settleUntil(() => stateOf() === state);
const lines = () => screen.getAllByTestId('u11-report-line').map((l) => l.textContent);
const handed = () => onSection.mock.calls.map(([s]) => (s === null ? null : s.lines[0]!.text));
const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('U45 report section states (BR452.1, functional-spec.md 4.3)', () => {
  it('says loading without a spinner, then that there is none yet (aria-busy only while loading)', async () => {
    let release: (v: unknown) => void = () => undefined;
    answer.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    mount();
    await until('loading');
    expect(screen.getByTestId('u11-report-briefing').getAttribute('aria-busy')).toBe('true');
    expect(lines()).toEqual(['조직 브리핑을 불러오는 중입니다']);
    await act(async () => release(org()));
    await until('none-yet');
    expect(lines()).toEqual(['조직 브리핑이 아직 없습니다 — 대시보드에서 만들 수 있습니다']);
    expect(screen.getByTestId('u11-report-briefing').hasAttribute('aria-busy')).toBe(false);
  });

  it('says off, not made and unavailable in one line each', async () => {
    answer.mockReturnValue(org({ state: 'off', packHash: '' }));
    const off = mount();
    await until('off');
    expect(lines()).toEqual(['브리핑이 꺼져 있습니다']);
    off.unmount();
    answer.mockReturnValue(done({ allDropped: true, droppedCount: 3, items: [] }));
    const notMade = mount();
    await until('not-made');
    expect(lines()).toEqual(['조직 브리핑을 만들지 못했습니다 — 버린 문장 3개']);
    notMade.unmount();
    answer.mockReturnValue(new ApiClientError('INTERNAL', 500, 'req-1'));
    mount();
    await until('unavailable');
    expect(lines()).toEqual(['조직 브리핑을 불러오지 못했습니다']);
  });

  it('shows a done briefing read only: the h2 head, the badge, evidence ids as text, no button', async () => {
    answer.mockReturnValue(
      done({
        items: [sentence('<b>굵게</b> <script>x</script> 안건')],
        anomalyNotes: [],
        nextDecisions: [],
      }),
    );
    mount();
    await until('shown');
    const place = screen.getByTestId('u11-report-briefing');
    expect(within(place).getByRole('heading', { level: 2 }).textContent).toContain('조직 브리핑');
    expect(within(place).getByTestId('u11-report-ai').textContent).toBe('AI 생성');
    expect(within(place).queryAllByRole('button')).toEqual([]);
    expect(lines()).toEqual([
      expect.stringMatching(/^브리핑 기준 시각: /),
      expect.stringMatching(/^만든 시각: /),
      '요약: 요약 문장 12시간 (근거: f-1)',
      '판정: 주의',
      '안건 1: <b>굵게</b> <script>x</script> 안건 (근거: f-1)',
      '버린 문장: 0개',
    ]);
    expect(place.querySelectorAll('b, script')).toHaveLength(0);
  });
});

describe('U45 report section polling and hand-ups (NFR1.454, PD-2, PD-3, RD-1)', () => {
  it('asks once a second while generating, never shows loading meanwhile, and stops when done', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    answer
      .mockReturnValueOnce(org({ state: 'generating' }))
      .mockReturnValueOnce(org({ state: 'generating' }))
      .mockReturnValueOnce(org({ state: 'generating' }))
      .mockReturnValue(done());
    mount();
    await until('generating');
    const seen: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      await tick(1_000);
      seen.push(stateOf()!);
    }
    expect(seen).toEqual(['generating', 'generating', 'shown']);
    expect(asked()).toEqual(Array(4).fill('/briefings?scope=org&lang=ko'));
    await tick(5_000);
    expect(asked()).toHaveLength(4);
    // Hand-ups after the first loading one: generating once (the same answer twice more is no
    // change), then the shown one - two (RD-1 (d)).
    expect(handed()).toEqual([
      '조직 브리핑을 불러오는 중입니다',
      '조직 브리핑을 만드는 중입니다',
      expect.stringMatching(/^2026/),
    ]);
    expect(onSection.mock.calls[2]![0]!.lines[2]!.label).toBe('요약');
  });

  it('asks again a second after a failed poll and then shows the done answer (review R-01)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const spies = (['error', 'warn', 'log'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => undefined),
    );
    answer
      .mockReturnValueOnce(org({ state: 'generating' }))
      .mockReturnValueOnce(new ApiClientError('INTERNAL', 500, 'req-1'))
      .mockReturnValue(done());
    mount();
    await until('generating');
    const timers = [vi.getTimerCount()];
    await tick(1_000);
    timers.push(vi.getTimerCount());
    expect(stateOf()).toBe('generating');
    expect(asked()).toHaveLength(2);
    await tick(1_000);
    await until('shown');
    timers.push(vi.getTimerCount());
    expect(asked()).toHaveLength(3);
    expect(timers).toEqual([1, 1, 0]);
    await tick(5_000);
    expect(asked()).toHaveLength(3);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  it('asks nothing more after a ready answer, five minutes later too', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    answer.mockReturnValue(org());
    mount();
    await until('none-yet');
    await tick(5 * 60_000);
    expect(asked()).toHaveLength(1);
  });

  it('hands a new section for a new time zone only, and none for a new snapshot', async () => {
    answer.mockReturnValue(done());
    const place = mount();
    await until('shown');
    expect(onSection.mock.calls.filter(([s]) => s !== null)).toHaveLength(2);
    place.redraw('UTC');
    await settleUntil(() => onSection.mock.calls.filter(([s]) => s !== null).length === 3);
    const states: string[] = [];
    const observer = new MutationObserver(() => states.push(stateOf()!));
    observer.observe(document.body, { subtree: true, attributes: true, childList: true });
    shell.dataVersion = 1;
    place.redraw('UTC');
    await settleUntil(() => asked().length === 2);
    await settleUntil(() => true);
    await act(() => new Promise<void>((resolve) => setImmediate(resolve)));
    observer.disconnect();
    expect(states.includes('loading')).toBe(false);
    expect(stateOf()).toBe('shown');
    expect(onSection.mock.calls.filter(([s]) => s !== null)).toHaveLength(3);
  });

  it('hands null when the place goes away and leaves no timer; a new place hands only its own', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    answer.mockReturnValue(org({ state: 'generating' }));
    const place = mount();
    await until('generating');
    expect(vi.getTimerCount()).toBe(1);
    // [다시 시도] draws a new part: the same as a new place key here.
    place.redraw('Asia/Seoul', 'b');
    await until('generating');
    const afterRetry = handed();
    expect(afterRetry.slice(-3)).toEqual([
      null,
      '조직 브리핑을 불러오는 중입니다',
      '조직 브리핑을 만드는 중입니다',
    ]);
    place.unmount();
    expect(onSection.mock.calls.at(-1)).toEqual([null]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('hands the new language at once on a switch (no earlier-language text)', async () => {
    answer.mockImplementation((path) =>
      path.endsWith('lang=en') ? new Promise(() => undefined) : done(),
    );
    const place = mount();
    await until('shown');
    shell.lang = 'en';
    place.redraw();
    await until('loading');
    const last = onSection.mock.calls.at(-1)![0]!;
    expect(last).toEqual({
      title: 'Organization briefing',
      evidenceWord: 'Evidence',
      lines: [{ label: '', text: 'Loading the organization briefing', evidenceIds: [] }],
    });
    expect(JSON.stringify(last)).not.toMatch(/[가-힣]/);
    expect(asked().at(-1)).toBe('/briefings?scope=org&lang=en');
  });

  it('writes nothing to the console or Storage and asks only the org path', async () => {
    const spies = (['error', 'warn', 'log', 'info'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => undefined),
    );
    const stored = vi.spyOn(Storage.prototype, 'setItem');
    answer
      .mockReturnValueOnce(new ApiClientError('INTERNAL', 500, 'req-1'))
      .mockReturnValue(done());
    const place = mount();
    await until('unavailable');
    place.unmount();
    mount();
    await until('shown');
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    expect(stored).not.toHaveBeenCalled();
    expect(new Set(asked())).toEqual(new Set(['/briefings?scope=org&lang=ko']));
  });
});
