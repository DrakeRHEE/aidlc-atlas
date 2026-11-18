// U42 settings containers (BR425.1, BR425.2; AC9.13.1-AC9.13.3; NFR3.421; PD-4): the read
// interval's [저장] is its Form action now and every container has one save button at most; the
// add form's kind, location and token inputs, the read interval and the baseline's rate,
// currency and hours each sit alone in the field width block, and what is not a target (the
// source table, the radio and the buttons) is not wrapped. The interval still saves the same way.
// Made-up data from the U2 fakes.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, inputIn, makeFake, type FakeU2 } from '../../u2-ingestion/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU2;
beforeEach(() => {
  resetU2State();
  fake = makeFake();
  const handlers = fakeHandlers(fake);
  const meta = {
    dataMode: 'demo' as const,
    snapshotId: 's',
    readAt: '2026-11-18T00:00:00.000Z',
    partial: false,
    failedSources: [],
  };
  vi.mocked(apiGet).mockImplementation((async (path: string) => {
    if (path === '/value/baseline') return { data: { set: false }, meta };
    if (path === '/briefings/settings') return { data: { sampleMode: true }, meta };
    return handlers.apiGet(path);
  }) as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

/** The save buttons ("저장") inside an element. */
const saves = (root: HTMLElement) =>
  within(root)
    .queryAllByRole('button')
    .filter((b) => b.textContent === '저장');
const inActions = (button: HTMLElement) => button.closest('[class*="awsui_actions"]') !== null;
const wrapped = (el: Element) => el.closest('[data-testid="field-width"]') !== null;

describe('U42 settings save buttons (BR425.2)', () => {
  it('puts the read interval [저장] in its Form actions, one per container', async () => {
    renderApp('/settings');
    const interval = await screen.findByTestId('settings-interval-form');
    expect(saves(interval)).toHaveLength(1);
    expect(saves(interval)[0]).toBe(screen.getByTestId('settings-interval-save'));
    expect(inActions(screen.getByTestId('settings-interval-save'))).toBe(true);
    const baseline = await screen.findByTestId('u10-baseline-form', {}, { timeout: 15_000 });
    expect(saves(baseline)).toHaveLength(1);
    expect(inActions(saves(baseline)[0]!)).toBe(true);
    expect(saves(screen.getByTestId('settings-add-form'))).toHaveLength(0);
  });

  it('still saves the interval through the moved button', async () => {
    renderApp('/settings');
    const input = inputIn(await screen.findByTestId('settings-interval-input'));
    await userEvent.clear(input);
    await userEvent.type(input, '15');
    await userEvent.click(screen.getByTestId('settings-interval-save'));
    await waitFor(() =>
      expect(fake.sent).toContainEqual({
        method: 'PUT',
        path: '/settings',
        body: { autoIntervalMinutes: 15 },
      }),
    );
  });
});

describe('U42 settings field width (BR425.1)', () => {
  it('wraps each target input of the add form and the read interval alone', async () => {
    renderApp('/settings');
    const add = await screen.findByTestId('settings-add-form');
    expect(wrapped(within(add).getByTestId('settings-add-kind'))).toBe(true);
    expect(wrapped(within(add).getByTestId('settings-add-location'))).toBe(true);
    expect(wrapped(screen.getByTestId('settings-interval-input'))).toBe(true);
    for (const block of screen.getAllByTestId('field-width')) {
      expect(block.querySelectorAll('input, button[aria-haspopup]').length).toBeLessThanOrEqual(1);
    }
    // Not targets: the source table and the buttons.
    expect(wrapped(screen.getByTestId('settings-source-table'))).toBe(false);
    expect(wrapped(screen.getByTestId('settings-add-submit'))).toBe(false);
    expect(wrapped(screen.getByTestId('settings-interval-save'))).toBe(false);
  });

  it('wraps the baseline rate, currency and hours', async () => {
    renderApp('/settings');
    await screen.findByTestId('u10-baseline-form', {}, { timeout: 15_000 });
    for (const id of ['u10-baseline-rate', 'u10-baseline-currency', 'u10-baseline-hours']) {
      expect(wrapped(screen.getByTestId(id)), id).toBe(true);
    }
    expect(wrapped(screen.getByTestId('u10-baseline-save'))).toBe(false);
  });
});
