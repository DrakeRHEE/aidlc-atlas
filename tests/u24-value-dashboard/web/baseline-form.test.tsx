// U24 settings section "조직 기준선" (BR224.1-BR224.2, BR227.1; AC2.1.1-AC2.1.3, AC2.2.3;
// NFR1.242, NFR3.241, NFR8.241): the two labelled inputs and the currency list filled from the
// saved baseline (disabled while it loads, a load failure said in place), the blur checks that
// refuse 0, negatives and non-numbers and keep [저장] disabled, one PUT with the button disabled
// while it runs, a failure that keeps every typed value and re-enables the button, the success
// that invalidates the value cache, and the link to the dashboard. Made-up values only.
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { BaselineSettingsPlace as BaselinePlace } from '../../../src/web/u10-value-insights/boundary.tsx';
import { isPositiveNumber } from '../../../src/web/u10-value-insights/BaselineSettingsSection.tsx';
import {
  resetValueInsightsCache,
  useValueInsights,
} from '../../../src/web/u10-value-insights/use-value-insights.ts';
import { inputIn } from '../../u2-ingestion/web/helpers.ts';
import { SAVED_BASELINE } from '../fixtures.ts';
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

const rate = () => inputIn(screen.getByTestId('u10-baseline-rate'));
const hours = () => inputIn(screen.getByTestId('u10-baseline-hours'));
const save = () => screen.getByTestId('u10-baseline-save') as HTMLButtonElement;
const ready = async () => {
  await screen.findByTestId('u10-baseline');
  await waitFor(() => expect(rate().disabled).toBe(false));
};

async function fill(user: ReturnType<typeof userEvent.setup>, rateText: string, hoursText: string) {
  await user.clear(rate());
  if (rateText !== '') await user.type(rate(), rateText);
  await user.clear(hours());
  if (hoursText !== '') await user.type(hours(), hoursText);
  await user.tab();
}

describe('baseline section (BR224.1)', () => {
  it('labels both inputs, lists the currencies and shows the saved values (AC2.1.1, AC2.1.3)', async () => {
    fake.baseline = { ...SAVED_BASELINE, currency: 'KRW', hourlyRate: 150_000 };
    renderValuePart(<BaselinePlace />);
    await ready();
    const section = screen.getByTestId('u10-baseline');
    expect(within(section).getByRole('heading', { name: '조직 기준선' })).toBeTruthy();
    expect(within(section).getByLabelText('엔지니어 시간당 환산 단가')).toBe(rate());
    expect(within(section).getByLabelText('상위 FR(요구사항)당 전통 개발 소요 시간(추정)')).toBe(
      hours(),
    );
    expect(rate().value).toBe('150000');
    expect(hours().value).toBe('16');
    const user = userEvent.setup();
    const currency = screen.getByTestId('u10-baseline-currency');
    expect(currency.textContent).toContain('KRW (원)');
    await user.click(within(currency).getByRole('button'));
    const options = await within(currency).findAllByRole('option');
    // The list only (no free text); Cloudscape adds a hidden "selected" word to the chosen one.
    expect(options).toHaveLength(2);
    expect(options[0]!.textContent).toBe('USD (미국 달러)');
    expect(options[1]!.textContent?.startsWith('KRW (원)')).toBe(true);
    expect(options[1]!.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('u10-baseline-to-card').getAttribute('href')).toBe('/');
  });

  it('refuses 0, negatives and empty values on blur and keeps [저장] disabled (AC2.1.2)', async () => {
    renderValuePart(<BaselinePlace />);
    await ready();
    const user = userEvent.setup();
    expect(save().disabled).toBe(true);
    await fill(user, '0', '-3');
    const section = screen.getByTestId('u10-baseline');
    expect(within(section).getAllByText('양수 숫자를 입력하세요')).toHaveLength(2);
    expect(save().disabled).toBe(true);
    await fill(user, '120', '');
    expect(within(section).getAllByText('양수 숫자를 입력하세요')).toHaveLength(1);
    expect(save().disabled).toBe(true);
    await fill(user, '120', '16.5');
    expect(within(section).queryAllByText('양수 숫자를 입력하세요')).toHaveLength(0);
    expect(save().disabled).toBe(false);
    // The help check only: the server (C41 400) is the boundary.
    expect(['abc', 'NaN', 'Infinity', ' ', '-1', '0', '1e-3'].map(isPositiveNumber)).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
  });
});

describe('saving (BR224.2)', () => {
  it('sends one PUT, disables the button while it runs and invalidates the value cache (NFR1.242)', async () => {
    function OrgProbe() {
      const state = useValueInsights(null);
      return <span data-testid="probe">{state.status}</span>;
    }
    renderValuePart(
      <>
        <BaselinePlace />
        <OrgProbe />
      </>,
    );
    await ready();
    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('loaded'));
    const before = fake.valueGets.filter((p) => p === '/value/insights').length;
    const user = userEvent.setup();
    await fill(user, '120', '16');
    fake.holdSave = true;
    await user.click(save());
    await waitFor(() => expect(save().disabled).toBe(true));
    await user.click(save());
    expect(fake.puts).toEqual([{ hourlyRate: 120, currency: 'USD', hoursPerTopFr: 16 }]);
    await act(async () => fake.held.forEach((release) => release()));
    expect((await screen.findByTestId('u10-baseline-saved')).textContent).toBe('저장했습니다.');
    expect(save().disabled).toBe(false);
    await waitFor(() =>
      expect(fake.valueGets.filter((p) => p === '/value/insights').length).toBe(before + 1),
    );
  });

  it('keeps every typed value and re-enables the button when the save fails (mockup 12)', async () => {
    renderValuePart(<BaselinePlace />);
    await ready();
    const user = userEvent.setup();
    await fill(user, '120', '16');
    fake.failSave = new ApiClientError('INVALID_INPUT', 400, 'r-400', {
      fields: [
        { field: 'hourlyRate', reason: 'not-positive' },
        { field: 'currency', reason: 'unknown-currency' },
      ],
    });
    await user.click(save());
    const section = screen.getByTestId('u10-baseline');
    expect(
      await within(section).findByText(
        '저장하지 못했습니다. 입력값은 그대로 두었으니 다시 시도하세요.',
      ),
    ).toBeTruthy();
    expect(within(section).getByText('양수 숫자를 입력하세요')).toBeTruthy();
    expect(within(section).getByText('목록의 통화를 고르세요')).toBeTruthy();
    expect([rate().value, hours().value]).toEqual(['120', '16']);
    // Typing again clears that field's server error; a server failure keeps the button.
    await user.type(rate(), '5');
    expect(within(section).queryByText('양수 숫자를 입력하세요')).toBeNull();
    fake.failSave = new ApiClientError('INTERNAL', 500, 'r-500');
    await user.click(save());
    await waitFor(() => expect(fake.puts).toHaveLength(2));
    await waitFor(() => expect(save().disabled).toBe(false));
    expect(rate().value).toBe('1205');
  });
});

describe('loading and language (BR227.1, NFR8.241)', () => {
  it('disables the inputs while the saved values load and says when they cannot be read', async () => {
    // The GET waits until the test fails it, so the loading state can be seen.
    let fail: (err: unknown) => void = () => undefined;
    const handlers = valueHandlers(fake);
    vi.mocked(apiGet).mockImplementation(((path: string) =>
      path === '/value/baseline'
        ? new Promise((_resolve, reject) => {
            fail = reject;
          })
        : handlers.apiGet(path)) as typeof apiGet);
    renderValuePart(<BaselinePlace />);
    const section = await screen.findByTestId('u10-baseline');
    expect(rate().disabled).toBe(true);
    expect(within(section).getByTestId('skeleton')).toBeTruthy();
    await act(async () => fail(new ApiClientError('READ_IN_PROGRESS', 409, 'r-1')));
    expect((await within(section).findByTestId('u10-baseline-load-failed')).textContent).toBe(
      '저장된 기준선을 불러오지 못했습니다.',
    );
    expect(rate().disabled).toBe(false);
    expect(rate().value).toBe('');
  });

  it('writes the section in English', async () => {
    renderValuePart(<BaselinePlace />, { lang: 'en' });
    await ready();
    const section = screen.getByTestId('u10-baseline');
    expect(within(section).getByRole('heading', { name: 'Organization baseline' })).toBeTruthy();
    expect(within(section).getByLabelText('Engineer hourly rate')).toBe(rate());
    expect(screen.getByTestId('u10-baseline-to-card').textContent).toBe('See the savings card →');
    expect(save().textContent).toBe('Save');
  });
});
