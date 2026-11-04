// Custom period through the date range picker's onChange (BR41.1, review R-03). Cloudscape's
// DateRangePicker is replaced by a stand-in that calls onChange with the value the real one
// would give, so the cost screen's onCustom path (address and page reset) is what is tested.
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { ac331World } from '../fixtures/cost-builder.ts';
import { makeU5Fake, u5Handlers, type FakeU5 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

interface PickerProps {
  value: { type: string; startDate: string; endDate: string } | null;
  onChange(event: { detail: { value: unknown } }): void;
}

vi.mock('@cloudscape-design/components/date-range-picker', () => ({
  default: (props: PickerProps) => (
    <div>
      <span data-testid="picker-value">
        {props.value ? `${props.value.startDate}|${props.value.endDate}` : 'none'}
      </span>
      <button
        type="button"
        data-testid="picker-apply"
        onClick={() =>
          props.onChange({
            detail: {
              value: { type: 'absolute', startDate: '2026-08-01', endDate: '2026-10-31' },
            },
          })
        }
      >
        apply
      </button>
      <button
        type="button"
        data-testid="picker-clear"
        onClick={() => props.onChange({ detail: { value: null } })}
      >
        clear
      </button>
    </div>
  ),
}));

let fake: FakeU5;
beforeEach(async () => {
  fake = makeU5Fake(await ac331World());
  const handlers = u5Handlers(fake, makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

describe('custom period', () => {
  it('puts the picked dates in the address, resets the page and asks with them', async () => {
    const user = userEvent.setup();
    renderApp(`/cost?period=custom&orgKey=${encodeURIComponent('github.com/demo-sample')}&page=3`);
    await screen.findByTestId('u5-range-picker');
    expect(screen.getByTestId('picker-value').textContent).toBe('none');
    await user.click(screen.getByTestId('picker-apply'));
    await waitFor(() =>
      expect(window.location.search).toBe(
        '?period=custom&from=2026-08-01&to=2026-10-31&orgKey=github.com%2Fdemo-sample',
      ),
    );
    await waitFor(() =>
      expect(fake.gets.at(-1)).toBe(
        `/cost/summary?level=org&key=${encodeURIComponent('github.com/demo-sample')}&from=2026-08-01&to=2026-10-31`,
      ),
    );
    expect(screen.getByTestId('picker-value').textContent).toBe('2026-08-01|2026-10-31');
    expect(screen.getByTestId('u5-period-text').textContent).toContain('2026-08-01 ~ 2026-10-31');
    // Clearing the picker keeps the custom choice without dates (all periods).
    await user.click(screen.getByTestId('picker-clear'));
    await waitFor(() =>
      expect(window.location.search).toBe('?period=custom&orgKey=github.com%2Fdemo-sample'),
    );
    expect(screen.getByTestId('u5-period-text').textContent).toContain('전체 기간');
  });
});
