// U11 BR84.6 (C26 intent.detail.cost): the cost number U5 puts into the intent detail summary
// tab - the amount with its estimate mark from /cost/summary?level=intent&key=, "진행 중" for an
// intent still running, '불러오지 못함' when the request fails and the reason when the intent
// has no cost information - and U5 now fills five number slots.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import { IntentCost } from '../../../src/web/u5-cost/IntentCostSlot.tsx';
import registration from '../../../src/web/u5-cost/register.ts';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { costSummary } from '../../u11-intent-detail/web/helpers.tsx';
import { makeU5Fake, u5Handlers, type FakeU5 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const KEY = 'github.com/demo-sample/shop/default/260501-sample';
const META = {
  dataMode: 'demo',
  snapshotId: 's',
  readAt: '2026-11-04T00:00:00.000Z',
  partial: false,
  failedSources: [],
  timeZone: 'Asia/Seoul',
  brokenCostFields: 0,
  nonMonotonicCostStages: 0,
} as const;

let fake: FakeU5;
beforeEach(() => {
  fake = makeU5Fake();
  const handlers = u5Handlers(fake, makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

function renderSlot() {
  const registrations = loadRegistrations();
  return render(
    <I18nProvider locale="ko" messages={[koMessages]}>
      <CatalogContext.Provider value={buildCatalog(registrations, 'ko')}>
        <ShellProvider registrations={registrations} lang="ko" onLangChange={() => undefined}>
          <IntentCost slotId="intent.detail.cost" context={{ intentKey: KEY }} />
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>,
  );
}

describe('intent.detail.cost slot (BR84.6)', () => {
  it("shows the intent's amount from /cost/summary?level=intent, and U5 fills five slots", async () => {
    fake.summary = () => ({ data: costSummary({ key: KEY }), meta: META });
    renderSlot();
    expect((await screen.findByTestId('u5-slot-intent-detail-value')).textContent).toBe(
      '$4.76* (추정치)',
    );
    expect(fake.gets).toContain(`/cost/summary?level=intent&key=${encodeURIComponent(KEY)}`);
    expect(Object.keys(registration.slots ?? {})).toHaveLength(5);
  });

  it("marks the amount as an estimate and adds '진행 중' for a running intent", async () => {
    fake.summary = () => ({
      data: costSummary({ key: KEY, totalUsd: '10.62', inProgressIntentCount: 1 }),
      meta: META,
    });
    renderSlot();
    const value = await screen.findByTestId('u5-slot-intent-detail');
    expect(value.textContent).toBe('$10.62* (추정치) 진행 중');
    expect(screen.getByText('(추정치)')).toBeTruthy();
  });

  it("shows '불러오지 못함' in its own place when the request fails", async () => {
    fake.fail = new ApiClientError('INTERNAL', 500, 'req-500');
    renderSlot();
    expect((await screen.findByTestId('u5-slot-failed')).textContent).toBe('불러오지 못함');
    expect(screen.queryByTestId('u5-slot-intent-detail')).toBeNull();
  });

  it('names the reason when the intent has no cost information', async () => {
    fake.summary = () => ({
      data: costSummary({
        key: KEY,
        totalUsd: '0.00',
        includedIntentCount: 0,
        excludedIntentCount: 1,
        excludedByReason: {
          'unknown-harness': 1,
          'other-harness': 0,
          'no-completed-stage': 0,
          'no-cost-record': 0,
        },
      }),
      meta: META,
    });
    renderSlot();
    expect((await screen.findByTestId('u5-slot-intent-detail-none')).textContent).toBe(
      '정보 없음 (하니스 모름)',
    );
    expect(screen.queryByTestId('u5-slot-intent-detail-value')).toBeNull();
  });
});
