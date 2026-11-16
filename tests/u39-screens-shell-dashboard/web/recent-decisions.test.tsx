// U39 recent decisions on the dashboard (BR395.1, BR395.2; AC9.2.5, SG-38, SG-22, SG-6): each of the
// five rows is badge -> person -> stage link with the intent -> time; the kind badge sits outside
// the link with its fill / tint weight; the link is named "단계 (단위)" and goes to the event in
// the intent detail; nothing is bold. U4 fake with made-up events from the U4 fixture.
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { localDateTime, stageText } from '../../../src/web/u4-decisions-time/format.ts';
import { intentDetailHref } from '../../../src/web/u4-decisions-time/paths.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import {
  CLONE_KIM,
  fixture,
  hit,
  makeU4Fake,
  timelineOf,
  u4Handlers,
} from '../../u4-decisions-time/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const t = (key: string) => key;
let recent: ReturnType<typeof hit>[] = [];
beforeEach(async () => {
  const timeline = await timelineOf({
    audit: { [CLONE_KIM]: fixture('per-question-summary.md') },
  });
  recent = timeline.events
    .filter((e) => ['A', 'R', 'a'].includes(e.letter ?? ''))
    .reverse()
    .slice(0, 5)
    .map((e) => hit(e));
  const fake = makeU4Fake();
  fake.recent = recent;
  const handlers = u4Handlers(fake, makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

async function rows(): Promise<HTMLElement[]> {
  renderApp('/');
  await waitFor(() => expect(screen.getAllByTestId('u4-slot-recent-item')).toHaveLength(5));
  return screen.getAllByTestId('u4-slot-recent-item');
}

describe('U39 recent decision rows (BR395.1)', () => {
  it('orders badge, person, stage with the intent, then the time in each of the five rows', async () => {
    for (const [i, row] of (await rows()).entries()) {
      const parts = [...row.children];
      expect(parts).toHaveLength(4);
      expect(parts[0]!.getAttribute('data-testid')).toBe('u4-kind');
      expect(parts[2]!.className).toBe('u4-recent__what');
      expect(parts[2]!.textContent).toContain(recent[i]!.context.intentLabel);
      expect(parts[3]!.textContent).toBe(localDateTime(recent[i]!.occurredAt, 'ko'));
    }
  });

  it('keeps the kind badge outside the link with its fill or tint weight (SG-22)', async () => {
    for (const row of await rows()) {
      const badge = within(row).getByTestId('decision-kind-badge');
      expect(badge.closest('a')).toBeNull();
      expect(['filled', 'tinted']).toContain(badge.getAttribute('data-weight'));
    }
  });

  it('names the link "단계 (단위)" and points it at the event in the intent detail', async () => {
    for (const [i, row] of (await rows()).entries()) {
      const h = recent[i]!;
      const link = within(row).getByRole('link');
      expect(link.textContent).toBe(stageText(t, h.stage, h.unit));
      expect(link.getAttribute('href')).toBe(intentDetailHref(h.intentKey, { event: h.eventId }));
    }
  });

  it('draws nothing bold (SG-6) and keeps the five rows (BR395.2)', async () => {
    const list = await rows();
    expect(list).toHaveLength(5);
    for (const row of list) expect(row.querySelector('strong, b')).toBeNull();
  });
});
