// U46 organization assignment and project detail empty states (US12.1 AC12.1.1, AC12.1.2;
// BR461.1, BR462.2; S3; NFR3.462): no unassigned project is the one new positive place - the
// decorative ✓ (aria-hidden) with the screen-reader words "좋은 소식" - and no assignment is
// a plain kit; the project with one team reuses the U28 team place for its empty summary table,
// and a project without teams draws its own place. Made-up projects (the U3 fake).
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import type { SpaceSummary } from '../../../src/shared/contracts/index.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import {
  fakeHandlers,
  makeFake,
  project,
  type FakeU3,
} from '../../u3-hierarchy-people/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU3;
beforeEach(() => {
  fake = makeFake();
  const handlers = fakeHandlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

/** The kit inside a place's test id, once the lazy chunk is in. */
async function kitIn(testId: string) {
  // The lazy chunk's first transform can take a moment on a loaded runner (U16 way).
  return within(await screen.findByTestId(testId, {}, { timeout: 4000 })).findByTestId(
    'empty-state',
    {},
    { timeout: 4000 },
  );
}

const titleOf = (kit: HTMLElement) => within(kit).getByTestId('empty-state-title').textContent;
const descriptionOf = (kit: HTMLElement) =>
  within(kit).getByTestId('empty-state-description').textContent;

/** A made-up team summary typed by the C-contract. */
const space = (projectKey: string, name: string, intentCount = 0): SpaceSummary => ({
  spaceKey: `${projectKey}/${name}`,
  projectKey,
  projectName: projectKey.split('/').pop() ?? projectKey,
  name,
  intentCount,
  orgKey: 'github.com/demo-platform',
});

describe('U46 organization assignment empty states (AC12.1.1, AC12.1.2)', () => {
  it('draws no unassigned project with the ✓ tone and its screen-reader words', async () => {
    for (const p of Object.values(fake.projects)) expect(p.orgKey).not.toBe('unassigned');
    renderApp('/settings/orgs');
    const kit = await kitIn('orgs-unassigned-empty');
    expect(kit.dataset.positive).toBe('true');
    expect(within(kit).getByTestId('empty-state-check').getAttribute('aria-hidden')).toBe('true');
    // The U22 screen-reader words of the positive tone (u10.visual.empty.positive).
    expect(kit.textContent).toContain('좋은 소식');
    expect(titleOf(kit)).toBe('미분류 프로젝트가 없습니다');
    expect(descriptionOf(kit)).toBe('새 프로젝트가 생기면 여기에 나타납니다');
  });

  it('draws no assignment as a plain kit (no ✓)', async () => {
    fake.assignments = [];
    renderApp('/settings/orgs');
    const kit = await kitIn('orgs-assignments-empty');
    expect(kit.dataset.positive).toBe('false');
    expect(within(kit).queryByTestId('empty-state-check')).toBeNull();
    expect(titleOf(kit)).toBe('지정한 프로젝트가 없습니다');
    expect(descriptionOf(kit)).toBe('위 목록에서 프로젝트를 조직에 지정하면 여기에 모입니다');
  });
});

describe('U46 project detail empty states (AC12.1.1)', () => {
  it("draws the only team's empty summary with the U28 team place", async () => {
    const p = project({ spaces: [space('github.com/demo-platform/orders', 'quiet')] });
    fake.projects[p.projectKey] = p;
    fake.spaces[`${p.projectKey}/quiet`] = {
      ...space(p.projectKey, 'quiet'),
      orgName: 'demo-platform',
      intents: [],
    };
    renderApp(`/projects/${encodeURIComponent(p.projectKey)}`);
    const kit = await kitIn('project-space-summary-empty');
    expect(titleOf(kit)).toBe('이 팀에는 아직 인텐트가 없습니다');
    expect(descriptionOf(kit)).toBe('이 팀의 첫 인텐트가 기록되면 여기에 보입니다');
  });

  it('draws a project without teams as its own place', async () => {
    const p = project({ spaces: [] });
    fake.projects[p.projectKey] = p;
    renderApp(`/projects/${encodeURIComponent(p.projectKey)}`);
    const kit = await kitIn('project-no-spaces');
    expect(titleOf(kit)).toBe('이 프로젝트에는 아직 팀이 없습니다');
    expect(descriptionOf(kit)).toBe('기록에 팀(스페이스)이 생기면 여기에 보입니다');
    expect(screen.queryByTestId('project-space-table')).toBeNull();
  });
});
