// U31 stale anomaly lines (BR317.3, AC7.1.2): a line from a stale source carries the "오래됨"
// tinted badge and "{time} 기준" in words (never colour alone); a fresh line has neither; the time
// is the shared date-time format, so it reads the same as in the notices. Made-up anomalies.
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { formatDateTime } from '../../../src/web/app-shell/visual/index.ts';
import { AnomalyRow } from '../../../src/web/u11-briefing/AnomalyRow.tsx';
import { anomaly, anomalyGet, list, renderPart } from '../../u32-anomalies/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(anomalyGet(() => list([])) as typeof apiGet);
});

const AT = '2026-11-10T03:00:00.000Z';
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

describe('U31 stale anomaly line (BR317.3)', () => {
  it('shows the stale badge and the time only on a stale line', () => {
    renderPart(
      <>
        <AnomalyRow anomaly={anomaly(1, { stale: true, staleAsOf: AT })} />
        <AnomalyRow anomaly={anomaly(2)} />
      </>,
    );
    const [stale, fresh] = screen.getAllByTestId('anomaly-row');
    const mark = within(stale!).getByTestId('anomaly-stale');
    expect(within(mark).getByTestId('anomaly-stale-badge').textContent).toBe('오래됨');
    expect(mark.textContent).toContain(`${formatDateTime(AT, 'ko', zone)} 기준`);
    expect(within(fresh!).queryByTestId('anomaly-stale')).toBeNull();
  });

  it('follows the screen language (en)', () => {
    renderPart(<AnomalyRow anomaly={anomaly(3, { stale: true, staleAsOf: AT })} />, { lang: 'en' });
    const mark = screen.getByTestId('anomaly-stale');
    expect(within(mark).getByTestId('anomaly-stale-badge').textContent).toBe('Stale');
    expect(mark.textContent).toContain(`as of ${formatDateTime(AT, 'en', zone)}`);
  });
});
