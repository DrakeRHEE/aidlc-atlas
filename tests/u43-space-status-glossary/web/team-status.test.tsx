// U43 team status cards (rules.md BR434.1, BR435.1-BR435.4, BR439.1; security-design.md SD-3,
// SD-6; scalability-design.md SCD-2; AC10.1.1-AC10.1.3): one h2 container with one card per
// space in the answer's order, the space name as an h3 link to the encoded team detail path, the
// three counts as words, the top anomaly's tinted severity badge with its kind and target or the
// positive empty line, the stale line, no container for no space, the loading line and the
// failure with [다시 시도], 200 cards in one drawing, and the place registered for
// dashboard.team-status through the lazy chunk. Made-up answers (C49 typed).
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SpaceStatus } from '../../../src/shared/contracts/index.ts';
import { ApiClientError, apiGet } from '../../../src/web/api/client.ts';
import { SLOT_OWNERS } from '../../../src/web/u3-hierarchy-people/slots.tsx';
import { TeamStatus } from '../../../src/web/u11-briefing/anomalies/TeamStatus.tsx';
import { DashboardTeamStatusPlace } from '../../../src/web/u11-briefing/boundary.tsx';
import registration from '../../../src/web/u11-briefing/register.ts';
import { anomaly, anomalyGet, renderPart } from '../../u32-anomalies/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

let answer: (path: string) => unknown;
const asked: string[] = [];
beforeEach(() => {
  asked.length = 0;
  answer = () => ({ items: [] });
  vi.mocked(apiGet).mockImplementation(
    anomalyGet((path) => {
      asked.push(path);
      return answer(path);
    }) as typeof apiGet,
  );
});
afterEach(() => vi.restoreAllMocks());

const space = (n: number, overrides: Partial<SpaceStatus> = {}): SpaceStatus => ({
  spaceKey: `github.com/demo-u43/p${n}/s${n}`,
  label: `팀-${n}`,
  counts: { inProgress: 2, completed: 1, blocked: 1 },
  top: anomaly(n, { severity: 'high', target: { kind: 'intent', key: 'k', label: `대상 ${n}` } }),
  stale: false,
  ...overrides,
});

describe('U43 team status cards (BR435.1)', () => {
  it('draws one card per space in the answer order, each name a link to its team', async () => {
    answer = () => ({ items: [space(3), space(1), space(2)] });
    renderPart(<TeamStatus />);
    const cards = await screen.findAllByTestId('team-status-card');
    expect(cards.map((c) => c.dataset.space)).toEqual([
      'github.com/demo-u43/p3/s3',
      'github.com/demo-u43/p1/s1',
      'github.com/demo-u43/p2/s2',
    ]);
    const link = within(cards[0]!).getByTestId('team-status-link');
    expect(link.textContent).toBe('팀-3');
    expect(link.getAttribute('href')).toBe('/spaces/github.com%2Fdemo-u43%2Fp3%2Fs3');
    // Code review Minor 3: same-named spaces stay apart for a screen reader (project added).
    expect(screen.getByRole('link', { name: '팀-3 (github.com/demo-u43/p3)' })).toBe(link);
    // U44 (BR446.3): the head text is a focusable span with the org line's target id.
    const head = screen.getByRole('heading', { level: 2, name: '팀 상황' });
    expect(head.querySelector('#atlas-team-status')?.getAttribute('tabindex')).toBe('-1');
    expect(within(cards[0]!).getByRole('heading', { level: 3 }).textContent).toBe('팀-3');
    expect(asked).toEqual(['/anomalies/spaces']);
  });

  it('says the three counts in words and the top anomaly with its badge, kind and target', async () => {
    answer = () => ({
      items: [
        space(1, {
          counts: { inProgress: 4, completed: 7, blocked: 2 },
          top: anomaly(1, { kind: 'stage-dwell', severity: 'medium' }),
        }),
      ],
    });
    renderPart(<TeamStatus />);
    const card = await screen.findByTestId('team-status-card');
    expect(within(card).getByTestId('team-status-counts').textContent).toBe(
      '진행 중 4 · 완료 7 · 막힘 2',
    );
    const badge = within(card).getByTestId('team-status-severity');
    expect(badge.textContent).toBe('주의');
    expect(badge.dataset.weight).toBe('tinted');
    expect(within(card).getByTestId('team-status-kind').textContent).toBe('오래 머문 단계');
    expect(within(card).getByTestId('team-status-target').textContent).toBe('라벨 1');
  });

  it('shows the positive line without an anomaly and the stale line, in both languages', async () => {
    answer = () => ({ items: [space(1, { top: null, stale: true })] });
    const view = renderPart(<TeamStatus />);
    expect((await screen.findByTestId('team-status-none')).textContent).toBe(
      '눈에 띄는 특이점이 없습니다',
    );
    expect(screen.queryByTestId('team-status-severity')).toBeNull();
    expect(screen.getByTestId('team-status-stale').textContent).toBe('마지막으로 읽은 데이터 기준');
    view.unmount();
    renderPart(<TeamStatus />, { lang: 'en' });
    expect((await screen.findByTestId('team-status-none')).textContent).toBe(
      'No anomalies stand out',
    );
    expect(screen.getByTestId('team-status-counts').textContent).toBe(
      'In progress 2 · Completed 1 · Blocked 1',
    );
  });

  it('draws nothing at all when there is no space', async () => {
    renderPart(<TeamStatus />);
    await waitFor(() => expect(asked).toHaveLength(1));
    await waitFor(() => expect(screen.queryByTestId('team-status')).toBeNull());
  });
});

describe('U43 team status states (BR435.4, NFR1.435, BR439.1)', () => {
  it('says loading, then a failure with [다시 시도] that asks again', async () => {
    let release: (v: unknown) => void = () => undefined;
    answer = () => new Promise((resolve) => (release = resolve));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderPart(<TeamStatus />);
    expect((await screen.findByTestId('team-status-loading')).textContent).toBe(
      '특이점을 불러오는 중',
    );
    await act(async () => release(new ApiClientError('READ_IN_PROGRESS', 409, 'r-1')));
    expect((await screen.findByTestId('team-status-failed')).textContent).toBe(
      '특이점을 불러오지 못했습니다.',
    );
    answer = () => ({ items: [space(1)] });
    fireEvent.click(screen.getByTestId('team-status-retry'));
    expect(await screen.findByTestId('team-status-card')).toBeTruthy();
    expect(asked).toHaveLength(2);
  });

  it('draws 200 cards in one drawing', async () => {
    answer = () => ({ items: Array.from({ length: 200 }, (_, i) => space(i + 1)) });
    renderPart(<TeamStatus />);
    expect(await screen.findAllByTestId('team-status-card')).toHaveLength(200);
  });

  it('fills dashboard.team-status through the lazy place of u11-briefing', async () => {
    expect(SLOT_OWNERS['dashboard.team-status']).toBe('u11-briefing');
    expect(registration.slots?.['dashboard.team-status']).toBe(DashboardTeamStatusPlace);
    answer = () => ({ items: [space(1)] });
    renderPart(<DashboardTeamStatusPlace />);
    expect(await screen.findByTestId('team-status-card')).toBeTruthy();
  });
});
