// U14 decision kind badges and avatars (BR102.1, BR104.1, BR101.2; AC8.3.1, AC7.4.1): the
// feed row header shows the C25 kind badge with its full name, the person's avatar and the
// relative time, holds no focusable element inside its expand button and keeps the facts of
// the earlier text header in the button's name; the graph point detail shows the badge and
// the avatar; an automatic approval and a finding disposition with its count; the decision
// search results show the badge as the link text. Made-up events.
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  DecisionEvent,
  DecisionHit,
  FindingDisposition,
} from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { DecisionKind } from '../../../src/web/u4-decisions-time/DecisionKind.tsx';
import { DecisionFeed } from '../../../src/web/u4-decisions-time/feed/DecisionFeed.tsx';
import type { Point } from '../../../src/web/u4-decisions-time/graph/layout.ts';
import { PointDetail } from '../../../src/web/u4-decisions-time/graph/GraphParts.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';
import { renderPart } from '../../u11-intent-detail/web/helpers.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { approval, at, event } from '../../u4-decisions-time/fixtures/time-inputs.ts';
import {
  CLONE_KIM,
  detailOf,
  fixture,
  makeU4Fake,
  timelineOf,
  u4Handlers,
  type FakeU4,
} from '../../u4-decisions-time/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let u4: FakeU4;
beforeEach(() => {
  u4 = makeU4Fake();
  const handlers = u4Handlers(u4, makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const park = { personKey: 'p-park', personId: 'p-park', displayName: 'Park Seoyeon' };
const EVENTS: DecisionEvent[] = [
  approval('A1', at('10:00')),
  event({ eventId: 'p1', occurredAt: at('12:00'), ...park }),
];

async function feed() {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  renderPart(<DecisionFeed />, detailOf(t, { events: EVENTS, segments: [], runs: [] }));
  return screen.getAllByTestId('u4-feed-head');
}

describe('U14 decision kind badges', () => {
  it('heads each feed row with the kind badge, full name and the avatar (AC8.3.1)', async () => {
    const [first, second] = await feed();
    expect(within(first!).getByTestId('decision-kind-badge').textContent).toBe('● A 승인');
    expect(within(second!).getByTestId('decision-kind-badge').textContent).toBe('• a 답변');
    expect(within(first!).getByTestId('avatar-circle').getAttribute('data-initial')).toBe('K');
    expect(within(second!).getByTestId('u4-person').textContent).toContain('Park Seoyeon');
  });

  it('keeps every focusable element out of the row button and the facts in its name', async () => {
    const [first] = await feed();
    const button = first!.closest('[role="button"], button') as HTMLElement;
    expect(button).not.toBeNull();
    expect(
      button.querySelectorAll(
        'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ).toHaveLength(0);
    const name = button.textContent ?? '';
    for (const part of ['A 승인', 'Kim Minji', 'intent-capture']) expect(name).toContain(part);
    // The relative time with the absolute time as screen reader text, both in the name.
    expect(first!.querySelector('time')?.textContent).toMatch(/\(.+\)$/);
  });

  it('shows the badge and the avatar in the graph point detail', async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    const point = { event: EVENTS[1]!, lane: 0, t: 0, x: 0, y: 0, shape: 'circle' } as Point;
    renderPart(
      <PointDetail point={point} onClose={() => undefined} onOpenInFeed={() => undefined} />,
      detailOf(t, { events: EVENTS, segments: [], runs: [] }),
    );
    const detail = screen.getByTestId('u4-graph-detail');
    expect(within(detail).getByTestId('decision-kind-badge').textContent).toBe('• a 답변');
    expect(within(detail).getByTestId('avatar').textContent).toBe('Park Seoyeon');
  });

  it('draws an automatic approval and a finding disposition with its count', () => {
    const { unmount } = renderIn(
      <DecisionKind event={{ letter: 'A', subkind: 'autonomous', findingDispositions: [] }} />,
    );
    const auto = screen.getByTestId('decision-kind-badge');
    expect(auto.getAttribute('data-meaning')).toBe('kind.autonomous');
    expect(auto.textContent).toBe('○ 자동 승인');
    unmount();
    const findings: FindingDisposition[] = Array.from({ length: 3 }, (_, i) => ({
      findingId: `R-0${i}`,
      status: 'Fixed',
      severity: null,
      artifact: null,
      note: null,
    }));
    renderIn(
      <DecisionKind event={{ letter: 'D', subkind: null, findingDispositions: findings }} />,
    );
    expect(screen.getByTestId('u4-kind').textContent).toBe('◆ D 지적 처리 3건');
  });

  it('uses the badge with the full name as the link text of a search result', async () => {
    const hit: DecisionHit = {
      ...EVENTS[0]!,
      kind: 'changes-requested',
      letter: 'R',
      subkind: null,
      context: {
        intentKey: 'k',
        intentLabel: 'made-up intent',
        spaceKey: 's',
        spaceName: 'team',
        projectKey: 'p',
        projectName: 'project',
        orgKey: 'o',
        orgName: 'org',
      },
    };
    u4.search = () => [hit];
    renderApp('/decisions');
    const link = await waitFor(() => screen.getByTestId('u4-search-hit'));
    expect(within(link).getByTestId('decision-kind-badge').textContent).toBe('■ R 변경 요청');
  });
});
