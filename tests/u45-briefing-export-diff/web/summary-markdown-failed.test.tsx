// U45 the report export when the org briefing chunk fails (BR452.1; NFR6.451; reliability-design.md
// RD-2): the place shows the LazyPlace failure line, the report numbers stay, and the Markdown export
// ends without an error with web-u8's one entry line - the place never handed a section. The
// section module is replaced by one that throws on load. Made-up answers only.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeU8Fake, SAMPLE, u8Handlers } from '../../u8-reports-analytics/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});
vi.mock('../../../src/web/u11-briefing/report/ReportBriefingSection.tsx', () => {
  throw new TypeError('chunk failed');
});

const created: Blob[] = [];
beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(u8Handlers(makeU8Fake()).apiGet as typeof apiGet);
  created.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    created.push(blob);
    return 'blob:test';
  });
  URL.revokeObjectURL = vi.fn();
});

describe('U45 report export without the section chunk (RD-2)', () => {
  it('keeps the numbers, shows the place failure and writes the could-not-load line', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderApp(`/reports?preset=custom&from=${SAMPLE.from}&to=${SAMPLE.to}`);
    const area = await screen.findByTestId('u8-report-area');
    expect(await within(area).findByTestId('anomaly-place-failed')).toBeTruthy();
    expect(within(area).getByTestId('u8-card-completed-value').textContent).toBe('3');
    await userEvent.click(within(screen.getByTestId('u8-export')).getAllByRole('button')[0]!);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Markdown' }));
    await waitFor(() => expect(created).toHaveLength(1));
    const text = await created[0]!.text();
    expect(text.endsWith('\n## 조직 브리핑을 불러오지 못했습니다\n')).toBe(true);
    expect(errors.mock.calls.filter(([name]) => name === 'u8-export-failed')).toEqual([]);
    expect(vi.mocked(apiGet).mock.calls.filter(([p]) => p.startsWith('/briefings'))).toEqual([]);
    errors.mockRestore();
  });
});
