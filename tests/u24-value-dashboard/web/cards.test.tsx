// U24 value parts on the screen (BR221-BR223, BR226, BR227.1; AC2.1.4, AC2.2.1, AC2.2.2,
// AC2.2.4, AC3.1.1, AC3.1.3, AC3.2.5, AC4.1.1, AC4.1.3, AC4.2.1, AC1.2.1, AC1.3.2; NFR6.241,
// NFR8.241, NFR10.241): the lead sentence with strong figures (ko, en) and left out when empty
// or failed, the four assurance rows with periods and links, the four savings states with the
// [추정] badge and the basis, the summary-tab line and the scale row, one shared organization
// request, and the place boundary - a failing chunk fails alone with a retry while the other
// parts stay. Made-up answers only; each part is drawn through its lazy place.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SlotProps } from '../../../src/web/app-shell/registry.ts';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import {
  AssurancePlace,
  LeadPlace,
  LeverageCellPlace,
  lazyPlace,
  SavingsPlace,
  ScaleLinePlace,
  ScaleRowPlace,
} from '../../../src/web/u10-value-insights/boundary.tsx';
import { resetValueInsightsCache } from '../../../src/web/u10-value-insights/use-value-insights.ts';
import { assuranceItem, ESTIMATED, insights, off } from '../fixtures.ts';
import { makeValueFake, renderValuePart, valueHandlers, type FakeValue } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeValue;
beforeEach(() => {
  resetValueInsightsCache();
  fake = makeValueFake();
  const handlers = valueHandlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const props: SlotProps = { slotId: 'test', context: {} };
const orgGets = () => fake.valueGets.filter((p) => p === '/value/insights');

describe('lead sentence (BR221)', () => {
  it('draws one sentence with the key figures in <strong>, in Korean and English (AC3.1.1, AC3.1.3)', async () => {
    const view = renderValuePart(<LeadPlace {...props} />);
    const lead = await screen.findByTestId('u10-lead');
    expect(lead.textContent).toBe(
      '최근 8주: 1명 · 인텐트 6건 완료 · 사람 개입 27.7% · $2,976 · 결정 907건 전부 추적 가능',
    );
    expect([...lead.querySelectorAll('strong')].map((s) => s.textContent)).toEqual([
      '1',
      '6',
      '27.7',
      '$2,976',
      '907',
    ]);
    view.unmount();
    resetValueInsightsCache();
    renderValuePart(<LeadPlace {...props} />, { lang: 'en' });
    expect((await screen.findByTestId('u10-lead')).textContent).toBe(
      'Last 8 weeks: 1 person · 6 intents completed · human involvement 27.7% · $2,976 · all 907 decisions traceable',
    );
  });

  it('leaves the block out when no fragment holds and when the request fails (AC3.2.5, BR227.1)', async () => {
    fake.org = insights({ lead: { fragments: [off('people'), off('cost')] } });
    const view = renderValuePart(<LeadPlace {...props} />);
    await waitFor(() => expect(orgGets()).toHaveLength(1));
    await waitFor(() => expect(screen.queryByTestId('skeleton')).toBeNull());
    expect(screen.queryByTestId('u10-lead')).toBeNull();
    expect(screen.getByTestId('u10-lead-place').textContent).toBe('');
    view.unmount();
    resetValueInsightsCache();
    fake.failInsights = new ApiClientError('READ_IN_PROGRESS', 409, 'r-1');
    renderValuePart(<LeadPlace {...props} />);
    await waitFor(() => expect(orgGets()).toHaveLength(2));
    await waitFor(() => expect(screen.queryByTestId('skeleton')).toBeNull());
    expect(screen.getByTestId('u10-lead-place').textContent).toBe('');
  });
});

describe('governance assurance card (BR222)', () => {
  it('shows four rows with half-up percentages, their periods and links (AC4.1.1, AC4.2.1)', async () => {
    renderValuePart(<AssurancePlace {...props} />);
    const card = await screen.findByTestId('u10-assurance');
    expect(within(card).getByRole('heading', { name: '감사 가능성' })).toBeTruthy();
    const rows = within(card).getAllByTestId('u10-assurance-row');
    expect(rows.map((r) => r.getAttribute('data-key'))).toEqual([
      'decision-trace',
      'named-approver',
      'finding-disposition',
      'chain-link',
    ]);
    expect(
      within(card)
        .getAllByTestId('u10-assurance-pct')
        .map((p) => p.textContent),
    ).toEqual(['100%', '97%', '100%', '96%']);
    expect(rows[0]!.textContent).toContain('(최근 8주)');
    expect(rows[3]!.textContent).toContain('(누적)');
    const links = within(card).getAllByTestId('u10-assurance-link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '/decisions',
      '/decisions',
      '/decisions',
      '/trace',
    ]);
    expect(links[3]!.getAttribute('aria-label')).toBe('추적: 요구 사슬 연결률');
  });

  it('drops only an empty-denominator row and says so inside the card on failure (AC4.1.3)', async () => {
    fake.org = insights({
      assurance: {
        items: [
          assuranceItem('decision-trace', 90),
          { key: 'named-approver', available: false },
          assuranceItem('finding-disposition', 80),
          assuranceItem('chain-link', 70),
        ],
      },
    });
    const view = renderValuePart(<AssurancePlace {...props} />);
    const card = await screen.findByTestId('u10-assurance');
    expect(within(card).getAllByTestId('u10-assurance-pct')).toHaveLength(3);
    expect(within(card).getByTestId('u10-assurance-empty').textContent).toBe('집계 대상 없음');
    view.unmount();
    resetValueInsightsCache();
    fake.failInsights = new ApiClientError('READ_IN_PROGRESS', 409, 'r-2');
    renderValuePart(<AssurancePlace {...props} />);
    expect((await screen.findByTestId('u10-assurance-failed')).textContent).toBe(
      '이 부분을 불러오지 못했습니다.',
    );
  });
});

describe('savings estimate card (BR223)', () => {
  it('guides to the settings while the baseline is unset, without a badge (AC2.2.2)', async () => {
    renderValuePart(<SavingsPlace {...props} />);
    const card = await screen.findByTestId('u10-savings');
    expect(card.getAttribute('data-state')).toBe('unset');
    expect(within(card).getByTestId('u10-savings-unset').textContent).toBe(
      '기준선을 설정하면 절감 추정이 보입니다.',
    );
    const button = within(card).getByTestId('u10-savings-to-settings');
    expect(button.getAttribute('href')).toBe('/settings');
    expect(within(card).queryByTestId('u10-savings-badge')).toBeNull();
  });

  it('shows the whole-money estimate with the [추정] badge and the basis (AC2.2.1)', async () => {
    fake.org = insights({ savings: ESTIMATED });
    renderValuePart(<SavingsPlace {...props} />);
    const card = await screen.findByTestId('u10-savings');
    expect(within(card).getByTestId('u10-savings-amount').textContent).toBe('$2,976');
    expect(within(card).getByTestId('u10-savings-badge').textContent).toBe('추정');
    const toggle = within(card).getByRole('button', { name: '계산 근거 보기' });
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle.getAttribute('aria-expanded')).toBe('true'));
    const items = [...within(card).getByTestId('u10-savings-basis').querySelectorAll('li')];
    expect(items.map((li) => li.textContent)).toEqual([
      '충족된 상위 FR: 15',
      '상위 FR당 기준 소요 시간: 16h (0.7일)',
      '실제 사람 차례 시간: 155.3h (6.5일)',
      '시간당 단가(기준선): $120',
      '절감 시간: 84.8h (3.5일)',
      '범위: 전체 누적(최근 8주 아님)',
    ]);
  });

  it('never shows an amount for a currency mismatch or a non-positive estimate (AC2.1.4, AC2.2.4)', async () => {
    fake.org = insights({ savings: { state: 'currency-mismatch', currency: 'KRW' } });
    const view = renderValuePart(<SavingsPlace {...props} />, { lang: 'en' });
    const mismatch = await screen.findByTestId('u10-savings-mismatch');
    expect(mismatch.textContent).toContain('Baseline currency KRW is not the cost currency (USD)');
    expect(screen.queryByTestId('u10-savings-badge')).toBeNull();
    view.unmount();
    resetValueInsightsCache();
    fake.org = insights({ savings: { ...ESTIMATED, state: 'non-positive', amountCents: -500 } });
    renderValuePart(<SavingsPlace {...props} />);
    const card = await screen.findByTestId('u10-savings');
    expect(card.getAttribute('data-state')).toBe('non-positive');
    expect(within(card).getByTestId('u10-savings-badge')).toBeTruthy();
    expect(within(card).queryByTestId('u10-savings-amount')).toBeNull();
    expect(card.textContent).not.toContain('-$5');
    expect(within(card).getByRole('button', { name: '계산 근거 보기' })).toBeTruthy();
  });
});

describe('summary line and scale row (BR226)', () => {
  // U40 (BR402.3 change line, BR402.7): the one line became the KPI cell (multiplier number,
  // hours secondary line) and the scale line under the row - from one shared request; an unknown
  // intent keeps the cell with "—" and "정보 없음" and draws no scale line.
  it("draws the intent's own leverage and scale, and the none cell for an unknown intent (AC1.3.2)", async () => {
    fake.intents['k/one'] = insights({
      leverage: { available: true, humanHours: 1.4, totalHours: 5.7, multiplier: 4.07 },
      scale: { completedUnits: 7, topFr: { met: 15, total: 16 }, nfrMet: 272 },
    });
    const both = (intentKey: string) => (
      <>
        <LeverageCellPlace slotId="intent.detail.leverage" context={{ intentKey }} />
        <ScaleLinePlace slotId="intent-summary.extra-line" context={{ intentKey }} />
      </>
    );
    const view = renderValuePart(both('k/one'));
    expect((await screen.findByTestId('u10-leverage')).textContent).toBe('×4.1');
    expect(screen.getByTestId('u10-leverage-hours').textContent).toBe(
      '사람 1.4h → 5.7h (0.2일) 분량',
    );
    expect((await screen.findByTestId('u10-leverage-scale')).textContent).toBe(
      '완료 단위 7 · 상위 FR 15/16 · NFR Met 272',
    );
    expect(fake.valueGets).toEqual(['/value/insights?intentKey=k%2Fone']);
    view.unmount();
    renderValuePart(both('k/none'));
    await waitFor(() => expect(fake.valueGets).toHaveLength(2));
    await waitFor(() => expect(screen.queryByTestId('skeleton')).toBeNull());
    expect((await screen.findByTestId('u10-leverage-none')).textContent).toBe('정보 없음');
    expect(screen.getByTestId('u10-leverage-place').textContent).toContain('—');
    expect(screen.getByTestId('u10-scale-line-place').textContent).toBe('');
  });

  it('writes the organization scale row and asks once for every organization part (AC1.2.1, BR227.1)', async () => {
    renderValuePart(
      <>
        <LeadPlace {...props} />
        <AssurancePlace {...props} />
        <SavingsPlace {...props} />
        <ScaleRowPlace {...props} />
      </>,
    );
    expect((await screen.findByTestId('u10-scale-text')).textContent).toBe(
      '완료 인텐트 6 · 완료 단위 21 · 상위 FR 15/16 · 하위 FR 66/67 · NFR Met 272',
    );
    await screen.findByTestId('u10-lead');
    await screen.findByTestId('u10-savings');
    expect(orgGets()).toEqual(['/value/insights']);
  });
});

describe('request failure path (BR227.1, review R-05)', () => {
  it('offers a retry inside the card that asks again and draws the answer', async () => {
    fake.failInsights = new ApiClientError('READ_IN_PROGRESS', 409, 'r-5');
    renderValuePart(<SavingsPlace {...props} />);
    const card = await screen.findByTestId('u10-savings');
    expect(within(card).getByTestId('u10-savings-failed').textContent).toBe(
      '이 부분을 불러오지 못했습니다.',
    );
    expect(orgGets()).toHaveLength(1);
    // The failure is not cached, so the retry button makes a fresh request (the hook's retry).
    await act(async () => fireEvent.click(within(card).getByTestId('u10-savings-retry')));
    await waitFor(() => expect(orgGets()).toHaveLength(2));
    // The card waits with its skeleton again, so the answer arrives in a newly drawn card.
    expect(await screen.findByTestId('u10-savings-unset')).toBeTruthy();
    expect(screen.getByTestId('u10-savings').getAttribute('data-state')).toBe('unset');
    expect(screen.queryByTestId('u10-savings-failed')).toBeNull();
  });

  it('gives the assurance card, the scale row and the summary line the same retry', async () => {
    fake.failInsights = new ApiClientError('INTERNAL', 500, 'r-6');
    renderValuePart(
      <>
        <AssurancePlace {...props} />
        <ScaleRowPlace {...props} />
      </>,
    );
    expect(await screen.findByTestId('u10-assurance-retry')).toBeTruthy();
    expect(await screen.findByTestId('u10-scale-retry')).toBeTruthy();
    // Each place offers its OWN way back: the assurance retry brings that card back and leaves
    // the row's retry for the row (whose own retry then reads the answer the card cached).
    await act(async () => fireEvent.click(screen.getByTestId('u10-assurance-retry')));
    await waitFor(() => expect(screen.getAllByTestId('u10-assurance-row')).toHaveLength(4));
    expect(screen.queryByTestId('u10-assurance-retry')).toBeNull();
    expect(screen.getByTestId('u10-scale-retry')).toBeTruthy();
    const asked = orgGets().length;
    await act(async () => fireEvent.click(screen.getByTestId('u10-scale-retry')));
    expect(await screen.findByTestId('u10-scale-text')).toBeTruthy();
    expect(orgGets()).toHaveLength(asked);
    fake.intents['k/fail'] = insights();
    fake.failInsights = new ApiClientError('INTERNAL', 500, 'r-7');
    // U40 (BR402.7, NFR3.402): the leverage cell's retry, then the focus on that cell's label.
    renderValuePart(
      <LeverageCellPlace slotId="intent.detail.leverage" context={{ intentKey: 'k/fail' }} />,
    );
    const retry = await screen.findByTestId('u10-leverage-retry');
    await act(async () => fireEvent.click(retry));
    expect(await screen.findByTestId('u10-leverage-cell')).toBeTruthy();
    expect(screen.getByTestId('u10-leverage-cell').contains(document.activeElement)).toBe(true);
  });
});

describe('place boundary (NFR10.241, design review R-02)', () => {
  it('fails one place alone with a retry while the other parts stay', async () => {
    const failing = vi.fn(() => Promise.reject(new Error('chunk load failed')));
    const BrokenCard = lazyPlace<SlotProps>(failing as never, 'card', 'broken');
    const BrokenLead = lazyPlace<SlotProps>(failing as never, 'line', 'broken-lead', true);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderValuePart(
      <>
        <BrokenLead {...props} />
        <BrokenCard {...props} />
        <AssurancePlace {...props} />
      </>,
    );
    expect((await screen.findByTestId('broken-failed')).textContent).toBe(
      '이 부분을 불러오지 못했습니다.',
    );
    // A failed card place keeps the card frame (no title since the entry-share cut, choice C).
    expect(within(screen.getByTestId('broken')).getByTestId('broken-retry')).toBeTruthy();
    expect(screen.getByTestId('broken-lead').textContent).toBe('');
    // The other part is untouched.
    expect(await screen.findByTestId('u10-assurance')).toBeTruthy();
    expect(error.mock.calls.some((call) => call[0] === 'u24-part-failed')).toBe(true);
    // A retry makes a new lazy component, so a chunk that loads now draws the part.
    failing.mockImplementation((() =>
      import('../../../src/web/u10-value-insights/SavingsCard.tsx').then((m) => ({
        default: m.SavingsCard,
      }))) as never);
    await act(async () => fireEvent.click(screen.getByTestId('broken-retry')));
    expect(await within(screen.getByTestId('broken')).findByTestId('u10-savings')).toBeTruthy();
    error.mockRestore();
  });
});
