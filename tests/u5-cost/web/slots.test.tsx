// The number slots U5 fills (BR42.1, W25; AC2.1.1, AC2.4.1, AC2.5.1, AC3.3.2, NFR1.48,
// NFR10.7) and the batch loader of the list cells.
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IntentCostItem } from '../../../src/shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import {
  createIntentCostLoader,
  intentCostLoader,
  isOversizedKey,
  OversizedKeyError,
  useIntentCost,
  type IntentCostLoader,
} from '../../../src/web/u5-cost/slots/intent-cost-loader.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import {
  makeFake,
  project,
  summaries,
  type FakeU3,
} from '../../u3-hierarchy-people/web/helpers.ts';
import { ac331World } from '../fixtures/cost-builder.ts';
import { makeU5Fake, u5Handlers, type FakeU5 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU5;
let u3: FakeU3;
function install(f: FakeU5, u3Fake = makeFake()) {
  fake = f;
  u3 = u3Fake;
  const handlers = u5Handlers(f, u3Fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}

const item = (intentKey: string, extra: Partial<IntentCostItem>): IntentCostItem => ({
  intentKey,
  status: 'has-cost',
  noInfoReason: null,
  usd: '1.00',
  inProgress: false,
  hasUnpriced: false,
  ...extra,
});

/** Costs of the U3 fake's demo-shaped intents. */
function demoCosts(keys: string[]): IntentCostItem[] {
  return keys.map((key) =>
    key.endsWith('weekly-digest') || key.endsWith('prompt-playground')
      ? item(key, { status: 'no-info', noInfoReason: 'unknown-harness', usd: null })
      : key.endsWith('refund-automation') || key.endsWith('checkout-redesign')
        ? item(key, {
            usd: key.endsWith('checkout-redesign') ? '10.62' : '26.74',
            inProgress: true,
          })
        : item(key, { usd: '41.40' }),
  );
}

beforeEach(async () => {
  intentCostLoader.clear();
  install({ ...makeU5Fake(await ac331World()), intents: demoCosts });
});

describe('U5 number slots', () => {
  it('fills the dashboard card with the app total and the estimate line (AC2.1.1)', async () => {
    renderApp('/');
    const card = await screen.findByTestId('u5-slot-dashboard-value');
    expect(card.textContent).toBe('$6.28* (추정치)');
    expect(screen.getByTestId('u5-slot-dashboard-line').textContent).toBe(
      '* 추정치 · Claude Code 작업만 · 1건 제외 (다른 하니스 1)',
    );
    expect(screen.getByTestId('u5-slot-dashboard-link').getAttribute('href')).toBe('/cost');
  });

  it("fills the project summary with that project's total (AC2.4.1)", async () => {
    const u3Fake = makeFake();
    const key = 'github.com/demo-sample/shop';
    u3Fake.projects[key] = project({
      projectKey: key,
      name: 'shop',
      orgKey: 'github.com/demo-sample',
    });
    install({ ...fake }, u3Fake);
    renderApp(`/projects/${encodeURIComponent(key)}`);
    expect((await screen.findByTestId('u5-slot-project-value')).textContent).toBe(
      '$6.28* (추정치)',
    );
    expect(fake.gets).toContain(`/cost/summary?level=project&key=${encodeURIComponent(key)}`);
  });

  it('shows amounts, in progress and no information with its reason in the list column (AC2.5.1, AC3.3.2)', async () => {
    renderApp('/intents');
    await waitFor(() => expect(screen.getAllByTestId('u5-slot-intent-cost')).toHaveLength(6));
    const texts = screen.getAllByTestId('u5-slot-intent-cost').map((c) => c.textContent);
    expect(texts).toContain('정보 없음 (하니스 모름)');
    expect(texts).toContain('$10.62* (추정치) 진행 중');
    expect(texts).toContain('$41.40* (추정치)');
    // One batch for the six rows of the list.
    expect(fake.gets.filter((g) => g.startsWith('/cost/intents'))).toHaveLength(1);
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toContain('비용');
    expect(u3.gets.some((g) => g.startsWith('/intents?'))).toBe(true);
  });

  it('batches 60 keys into 2 requests, asks once per data version and drops answers of a cell that moved on', async () => {
    const batches: string[][] = [];
    const loader = createIntentCostLoader(async (keys) => {
      batches.push([...keys]);
      return keys.map((k) => item(k, {}));
    });
    const keys = Array.from({ length: 60 }, (_, i) => `github.com/demo-x/p/default/2610${i}`);
    await Promise.all([...keys, keys[0]!].map((k) => loader.load(k, 0)));
    expect(batches.map((b) => b.length)).toEqual([50, 10]);
    await Promise.all(keys.map((k) => loader.load(k, 0)));
    expect(batches).toHaveLength(2);
    await loader.load(keys[0]!, 1);
    expect(batches).toHaveLength(3);

    const releases = new Map<string, (i: IntentCostItem) => void>();
    const manual: IntentCostLoader = {
      load: (key) => new Promise((resolve) => releases.set(key, resolve)),
      clear: () => undefined,
    };
    function Cell({ intentKey }: { intentKey: string }) {
      const { item: found, loading } = useIntentCost(intentKey, manual);
      return <span data-testid="cell">{loading ? '…' : found?.usd}</span>;
    }
    const wrap = (key: string) => (
      <ShellProvider registrations={[]} lang="ko" onLangChange={() => undefined}>
        <Cell intentKey={key} />
      </ShellProvider>
    );
    const { rerender } = render(wrap('a'));
    rerender(wrap('b'));
    await act(async () => releases.get('b')!(item('b', { usd: '2.00' })));
    await act(async () => releases.get('a')!(item('a', { usd: '9.99' })));
    expect(screen.getByTestId('cell').textContent).toBe('2.00');
  });

  it('draws the U3 numbers and the list first while the cost answers are late (NFR1.48)', async () => {
    fake.hold = true;
    renderApp('/');
    // U18 (BR118.4): the orgs card keeps the same value inside the (rendered) detailed-numbers
    // section. U39 (BR393.2): the ready signal is the organization list (the summary line is
    // gone); it is drawn from the same /dashboard answer.
    await screen.findByTestId('dashboard-org-table');
    expect(screen.getByTestId('dashboard-card-orgs-value').textContent).toBe('2');
    expect(within(screen.getByTestId('u5-slot-dashboard')).getByText('…')).toBeTruthy();
    await act(async () => {
      for (const release of fake.held.splice(0)) release();
    });
    expect((await screen.findByTestId('u5-slot-dashboard-value')).textContent).toBe(
      '$6.28* (추정치)',
    );
  });

  it('flushes each data version on its own and never sends a key longer than the query limit (review R-05)', async () => {
    const batches: Array<string[]> = [];
    const loader = createIntentCostLoader(async (keys) => {
      batches.push([...keys]);
      return keys.map((k) => item(k, {}));
    });
    // Keys of two versions in one tick go out as two requests, one per version.
    const [a0, b1] = await Promise.all([loader.load('a', 0), loader.load('b', 1)]);
    expect([a0?.intentKey, b1?.intentKey]).toEqual(['a', 'b']);
    expect(batches).toEqual([['a'], ['b']]);
    // A key whose encoded query alone exceeds 8,000 characters fails its cell only.
    const huge = `github.com/demo-x/p/default/${'가'.repeat(1_000)}`;
    expect(isOversizedKey(huge)).toBe(true);
    const [big, ok] = await Promise.allSettled([loader.load(huge, 2), loader.load('c', 2)]);
    expect(big.status).toBe('rejected');
    expect((big as PromiseRejectedResult).reason).toBeInstanceOf(OversizedKeyError);
    expect(ok.status).toBe('fulfilled');
    expect(batches.at(-1)).toEqual(['c']);
    expect(batches.flat()).not.toContain(huge);
    // The failure is not kept: asking again queues the key again (and fails again).
    await expect(loader.load(huge, 2)).rejects.toBeInstanceOf(OversizedKeyError);
  });

  it("shows '불러오지 못함' in the failed slot only (BR42.1, NFR10.7)", async () => {
    fake.fail = new ApiClientError('INTERNAL', 500, 'req-500');
    renderApp('/intents');
    await waitFor(() => expect(screen.getAllByTestId('u5-slot-failed')).toHaveLength(6));
    expect(screen.getAllByTestId('u3-intent-name-link').map((l) => l.textContent)).toEqual(
      summaries().map((s) => s.label),
    );
    expect(screen.queryByText('데이터를 불러오지 못했습니다')).toBeNull();
  });
});
