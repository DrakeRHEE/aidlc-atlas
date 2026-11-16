// U38 table rules (BR381.4, BR384.1-BR384.4, BR384.6; AC6.1.3, AC6.4.1, AC6.4.2): the three list
// screens use the full-page variant; the wide tables pin their name column (first: 1 / first: 2);
// number cells and headers are end-aligned blocks; an empty cell is "—" heard as "값 없음"; a trace
// row empty for one reason says it once (a tinted badge beside the name, two states), while a
// before-tracing row keeps its values. The Cloudscape Table is wrapped by a pass-through spy so the
// props it received can be read; jsdom draws no layout, so the scrolling itself is e2e's.
import { render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { IntentList } from '../../../src/web/u1-walking-skeleton/IntentList.tsx';
import { Ranking } from '../../../src/web/u5-cost/Ranking.tsx';
import { fetchTraceList } from '../../../src/web/u9-traceability/api.ts';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';
import { makeU6Fake, u6Handlers } from '../../u6-governance/web/helpers.ts';
import { env, fr, listRow, nfr, shellHandlers } from '../../u9-traceability/web/helpers.tsx';

const seen = vi.hoisted(() => [] as Array<Record<string, unknown>>);

vi.mock('@cloudscape-design/components/table', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@cloudscape-design/components/table')>();
  function SpyTable(props: Record<string, unknown>) {
    seen.push(props);
    return createElement(actual.default as never, props as never);
  }
  return { ...actual, default: SpyTable };
});
vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});
vi.mock('../../../src/web/u9-traceability/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/u9-traceability/api.ts')>();
  return { ...actual, fetchTrace: vi.fn(), fetchTraceNodes: vi.fn(), fetchTraceList: vi.fn() };
});

function useHandlers(handlers: { apiGet: unknown; apiSend: unknown }) {
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}

beforeEach(() => {
  seen.length = 0;
  useHandlers(shellHandlers({ snapshotId: 'snap-1' }));
  vi.mocked(fetchTraceList).mockReset();
});

const lastProps = (testId: string) =>
  [...seen].reverse().find((p) => p['data-testid'] === testId) ?? seen.at(-1)!;

async function openTrace(rows = [listRow()]) {
  vi.mocked(fetchTraceList).mockResolvedValue(env(rows));
  window.history.pushState(null, '', '/trace');
  render(<App registrations={loadRegistrations()} />);
  const table = await screen.findByTestId('u9-list-table');
  await within(table).findAllByTestId('u9-list-link');
  return table;
}
const traceRows = () => within(screen.getByTestId('u9-list-table')).getAllByRole('row').slice(1);

describe('table variants and pinned columns (BR384.1, BR381.4, AC6.4.1)', () => {
  it('draws the trace, intent and document lists as full-page tables', async () => {
    await openTrace();
    expect(lastProps('u9-list-table').variant).toBe('full-page');
    window.history.pushState(null, '', '/intents');
    const intents = render(<App registrations={loadRegistrations()} />);
    await within(intents.container).findAllByTestId('u3-intent-name-link');
    expect(seen.filter((p) => p.trackBy === 'intentKey').at(-1)!.variant).toBe('full-page');
    useHandlers(u6Handlers(makeU6Fake()));
    window.history.pushState(null, '', '/documents');
    const docs = render(<App registrations={loadRegistrations()} />);
    await within(docs.container).findAllByTestId('u6-doc-title', {}, { timeout: 15_000 });
    expect(lastProps('u6-documents-table').variant).toBe('full-page');
  });

  it('pins the name column: first 1 for the intent lists, first 2 for trace and the ranking', async () => {
    await openTrace();
    expect(lastProps('u9-list-table').stickyColumns).toEqual({ first: 2 });
    seen.length = 0;
    renderIn(
      <IntentList
        scope={{ page: 1 }}
        response={{
          data: [],
          meta: {
            dataMode: 'demo',
            snapshotId: 's',
            readAt: '',
            partial: false,
            failedSources: [],
          },
        }}
        loading={false}
      />,
    );
    expect(seen.at(-1)!.stickyColumns).toEqual({ first: 1 });
    expect(seen.at(-1)!.wrapLines).toBe(true);
    seen.length = 0;
    renderIn(
      <Ranking
        rows={[]}
        page={{ page: 1, pageSize: 20, total: 0 }}
        totalUsd="0.00"
        onPage={() => {}}
      />,
    );
    expect(seen.at(-1)!.stickyColumns).toEqual({ first: 2 });
  });
});

describe('number and empty cells (BR384.2, BR384.3)', () => {
  it('end-aligns the ratio and broken columns, header and cells', async () => {
    const table = await openTrace([listRow({ brokenCount: 3 })]);
    const headers = within(table)
      .getAllByTestId('number-header')
      .map((h) => h.textContent);
    expect(headers).toEqual(['상위 FR', '하위 FR', '끊김']);
    const cells = within(traceRows()[0]!).getAllByTestId('number-cell');
    expect(cells.map((c) => [c.className, c.textContent])).toEqual([
      ['atlas-num-cell', '1/2'],
      ['atlas-num-cell', '3/4'],
      ['atlas-num-cell', '3'],
    ]);
  });

  it('draws an empty cell as "—" seen and "값 없음" heard', async () => {
    const table = await openTrace([listRow({ topFr: undefined })]);
    const empty = within(table).getByTestId('empty-cell');
    expect(empty.querySelector('[aria-hidden="true"]')!.textContent).toBe('—');
    expect(empty.querySelector('.atlas-visually-hidden')!.textContent).toBe('값 없음');
  });
});

describe('one reason per row (BR384.4, AC6.4.2)', () => {
  it('says "추적 정보 없음" and "아직 추적 전" once each, beside the name, as tinted badges', async () => {
    await openTrace([
      listRow({ intentKey: 'k-none', label: 'none', hasTrace: false, topFr: undefined }),
      listRow({ intentKey: 'k-wait', label: 'wait', traceState: 'not-yet' }),
    ]);
    const [none, wait] = traceRows();
    for (const [row, text, meaning] of [
      [none!, '추적 정보 없음', 'trace.not-applicable'],
      [wait!, '아직 추적 전', 'trace.in-progress'],
    ] as const) {
      expect(row.textContent!.split(text)).toHaveLength(2);
      const badge = within(within(row).getByTestId('u38-row-reason')).getByTestId('status-badge');
      expect([badge.dataset.meaning, badge.dataset.weight]).toEqual([meaning, 'tinted']);
      expect(within(row).getAllByTestId('empty-cell')).toHaveLength(4);
    }
  });

  it('keeps the values of a before-tracing row and only tints its badge', async () => {
    await openTrace([
      listRow({
        intentKey: 'k-before',
        label: 'before',
        traceState: 'before-tracing',
        topFr: fr(2, 5),
        subFr: fr(1, 4),
        nfrMet: nfr(3, 6),
        brokenCount: 7,
      }),
    ]);
    const [row] = traceRows();
    expect(
      within(row!)
        .getAllByTestId('u26-before-ratio')
        .map((r) => r.textContent),
    ).toEqual(['2/5', '1/4', '3/6']);
    expect(within(row!).getByTestId('u26-before-broken').textContent).toBe('7');
    const badge = within(within(row!).getByTestId('u26-before-badge')).getByTestId('status-badge');
    expect([badge.dataset.meaning, badge.dataset.weight]).toEqual(['trace.deferred', 'tinted']);
    expect(within(row!).queryByTestId('u38-row-reason')).toBeNull();
  });
});
