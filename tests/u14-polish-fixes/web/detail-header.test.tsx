// U14 intent detail header (BR101.1, BR101.2, BR99.2; AC8.2.1, AC7.3.2): the same header part
// shows a complete intent's progress on the intent detail screen and inside the explorer (one
// C29 key), writes the start time in the app language, and the intent detail screen puts the
// intent name in the document title. Made-up progress numbers over the demo-shaped fake.
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IntentDetail } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { formatDateTime } from '../../../src/web/app-shell/visual/index.ts';
import { IntentDetailHeader } from '../../../src/web/u1-walking-skeleton/IntentDetailHeader.tsx';
import { demoData } from '../../u1-walking-skeleton/web/helpers/fake-api.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import {
  CLONE_KIM,
  fixture,
  makeU4Fake,
  timelineOf,
  u4Handlers,
} from '../../u4-decisions-time/web/helpers.ts';
import {
  progressFake,
  progressRow,
  renderInShell,
  u14Handlers,
  type ProgressFake,
} from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let progress: ProgressFake;
const complete = demoData().intents.find((i) => i.label === 'order-history-export')!;
const stage = () => screen.getByTestId('intent-progress').textContent;

beforeEach(() => {
  progress = progressFake();
  progress.rows.set(complete.intentKey, progressRow(complete.intentKey, 9, 11));
  const handlers = u14Handlers(makeFake(), progress);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

describe('U14 intent detail header', () => {
  it('shows the progress of a complete intent in the explorer and in the part itself', async () => {
    renderApp(`/explore?intentKey=${encodeURIComponent(complete.intentKey)}`);
    // The explorer is a lazy route (U19): its first on-demand transform on a loaded CI runner
    // can exceed the 1 s default wait, so the first await carries an explicit allowance.
    await screen.findByTestId('intent-detail-header', undefined, { timeout: 15_000 });
    await waitFor(() => expect(stage()).toBe('✓ 완료 · 끝난 단계 9 / 11'));
    expect(progress.asked).toEqual([[complete.intentKey]]);
  });

  it('writes the start time in the app language', async () => {
    const intent: IntentDetail = { ...complete, startedAt: '2026-10-15T01:20:00.000Z' };
    renderInShell(<IntentDetailHeader intent={intent} />, { lang: 'en' });
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(
      await screen.findByText(formatDateTime('2026-10-15T01:20:00.000Z', 'en', zone)),
    ).toBeTruthy();
    await waitFor(() => expect(stage()).toBe('✓ Complete · stages done 9 / 11'));
  });

  it('names the intent in the document title of the intent detail screen (AC7.3.2)', async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    progress.rows.set(t.intentKey, progressRow(t.intentKey, 5, 7));
    const u4 = u4Handlers(makeU4Fake([t]));
    const detailPath = `/intents/${encodeURIComponent(t.intentKey)}`;
    vi.mocked(apiGet).mockImplementation((async (path: string) => {
      if (path.startsWith('/intents/progress'))
        return u14Handlers(makeFake(), progress).apiGet(path);
      const answer = await u4.apiGet(path);
      // The detail answer of a complete intent (the U4 fake's sample is in progress).
      return path === detailPath
        ? { ...answer, data: { ...(answer.data as IntentDetail), status: 'complete' } }
        : answer;
    }) as typeof apiGet);
    renderApp(detailPath);
    await waitFor(() => expect(document.title).toBe('sample · 인텐트 — AIDLC Atlas'));
    // The same header part, with the same progress cell, on the intent detail screen.
    await waitFor(() => expect(stage()).toBe('✓ 완료 · 끝난 단계 5 / 7'));
  });
});
