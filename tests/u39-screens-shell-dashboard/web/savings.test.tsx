// U39 savings estimate card (BR396.1, BR396.2; AC9.2.4, SG-4, SG-22): the amount is the metric size
// (the U37 24/30 type tokens, bold, tabular digits) instead of display-l; the "추정" badge is the
// tinted name-tag badge keeping its test id; the amount and the badge are unchanged in value and
// still absent where they were absent (non-positive keeps the badge only). Made-up answers.
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import type { SlotProps } from '../../../src/web/app-shell/registry.ts';
import { SavingsPlace } from '../../../src/web/u10-value-insights/boundary.tsx';
import { resetValueInsightsCache } from '../../../src/web/u10-value-insights/use-value-insights.ts';
import { ESTIMATED, insights } from '../../u24-value-dashboard/fixtures.ts';
import {
  makeValueFake,
  renderValuePart,
  valueHandlers,
  type FakeValue,
} from '../../u24-value-dashboard/web/helpers.tsx';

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

const props: SlotProps = { slotId: 'dashboard.savings', context: {} };

describe('U39 savings card (BR396)', () => {
  it('draws the amount at the metric size with tabular digits (BR396.1)', async () => {
    fake.org = insights({ savings: ESTIMATED });
    renderValuePart(<SavingsPlace {...props} />);
    const amount = await screen.findByTestId('u10-savings-amount');
    expect(amount.textContent).toBe('$2,976');
    expect(amount.className).toBe('atlas-number');
    expect(amount.style.fontSize).toBe('var(--atlas-font-metric-size)');
    expect(amount.style.lineHeight).toBe('var(--atlas-font-metric-line-height)');
    expect(amount.style.fontWeight).toBe('700');
    expect(amount.closest('[class*="font-size-display-l"]')).toBeNull();
  });

  it('draws the "추정" badge as the tinted badge with its earlier test id (BR396.2)', async () => {
    fake.org = insights({ savings: ESTIMATED });
    renderValuePart(<SavingsPlace {...props} />);
    const card = await screen.findByTestId('u10-savings');
    const badge = within(card).getByTestId('u10-savings-badge');
    expect(badge.textContent).toBe('추정');
    expect(badge.getAttribute('data-weight')).toBe('tinted');
    expect(badge.getAttribute('data-meaning')).toBe('neutral');
    expect(card.querySelector('[class*="awsui_badge"]')).toBeNull();
  });

  it('keeps the badge without an amount for a non-positive estimate', async () => {
    fake.org = insights({ savings: { ...ESTIMATED, state: 'non-positive', amountCents: -500 } });
    renderValuePart(<SavingsPlace {...props} />);
    const card = await screen.findByTestId('u10-savings');
    expect(within(card).getByTestId('u10-savings-badge').getAttribute('data-weight')).toBe(
      'tinted',
    );
    expect(within(card).queryByTestId('u10-savings-amount')).toBeNull();
  });
});
