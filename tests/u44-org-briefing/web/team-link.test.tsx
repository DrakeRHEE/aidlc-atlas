// U44 '팀별 브리핑 보기' (AC3.8.3; BR446.3; SD-7; NFR3.442): with the team status head on the
// screen the link scrolls to it - smoothly, or at once with reduced motion - and focuses it, with
// the default move stopped; without it (not loaded, failed, no space) the explorer opens. The
// link's target is the head's id that TeamStatus.tsx gives. Made-up answers only.
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { TEAM_STATUS_HEAD_ID } from '../../../src/web/u11-briefing/anomalies/TeamStatus.tsx';
import { DashboardOrgBriefingPlace } from '../../../src/web/u11-briefing/boundary.tsx';
import { briefingGet, briefingSend, renderPart } from '../../u33-briefing-thread/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const off = {
  scope: { kind: 'org', label: 'organization' },
  lang: 'ko',
  state: 'off',
  packHash: '',
  sample: false,
};
let scroll: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(briefingGet(() => off) as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(briefingSend(() => off) as typeof apiSend);
  scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll as unknown as Element['scrollIntoView'];
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  vi.restoreAllMocks();
  document.getElementById(TEAM_STATUS_HEAD_ID)?.remove();
});

function head(): HTMLElement {
  const span = document.createElement('span');
  span.id = TEAM_STATUS_HEAD_ID;
  span.tabIndex = -1;
  span.textContent = '팀 상황';
  document.body.appendChild(span);
  return span;
}

const reduced = (matches: boolean) =>
  vi
    .spyOn(window, 'matchMedia')
    .mockImplementation((query: string) => ({ matches, media: query }) as MediaQueryList);

describe('U44 team link (BR446.3, SD-7)', () => {
  it('scrolls smoothly to the team status head and focuses it, staying on the dashboard', async () => {
    const target = head();
    reduced(false);
    renderPart(<DashboardOrgBriefingPlace />);
    const link = await screen.findByTestId('org-briefing-teams');
    expect(link.getAttribute('href')).toBe(`#${TEAM_STATUS_HEAD_ID}`);
    fireEvent.click(link);
    expect(scroll).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' });
    expect(document.activeElement).toBe(target);
    expect(window.location.pathname).toBe('/');
  });

  it('moves at once with reduced motion', async () => {
    const target = head();
    reduced(true);
    renderPart(<DashboardOrgBriefingPlace />);
    fireEvent.click(await screen.findByTestId('org-briefing-teams'));
    expect(scroll).toHaveBeenCalledWith({ block: 'start', behavior: 'auto' });
    expect(document.activeElement).toBe(target);
  });

  it('opens the explorer when the team status head is not on the screen', async () => {
    renderPart(<DashboardOrgBriefingPlace />);
    fireEvent.click(await screen.findByTestId('org-briefing-teams'));
    expect(scroll).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe('/explore');
  });
});
