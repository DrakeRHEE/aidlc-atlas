// Project and team details (BR20.1-BR20.3, AC2.4.1-AC2.4.3, AC2.5.1-AC2.5.3, NFR7.7, NFR10.5).
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SpaceSummary } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, project, summaries, type FakeU3 } from './helpers.ts';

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

const space = (projectKey: string, name: string, intentCount = 1): SpaceSummary => ({
  spaceKey: `${projectKey}/${name}`,
  projectKey,
  projectName: projectKey.split('/').pop() ?? projectKey,
  name,
  intentCount,
  orgKey: 'github.com/demo-platform',
});

const openProject = (key: string) => renderApp(`/projects/${encodeURIComponent(key)}`);

describe('project and team details', () => {
  it('names the mapping source in words: automatic, administrator, unassigned with its reason (NFR7.7)', async () => {
    const cases: Array<[Partial<ReturnType<typeof project>>, string]> = [
      [{}, '자동(저장소 위치)'],
      [{ orgSource: 'admin', orgKey: 'admin/platform', orgName: 'Platform' }, '관리자 지정'],
      [
        { orgKey: 'unassigned', unassignedReason: 'mixed-orgs', orgName: '미분류' },
        '미분류 — 저장소들이 서로 다른 Git 조직에 있음',
      ],
    ];
    for (const [overrides, text] of cases) {
      const p = project({ projectKey: `k-${text}`, ...overrides });
      fake.projects[p.projectKey] = p;
      const { unmount } = openProject(p.projectKey);
      expect((await screen.findByTestId('project-org-source')).textContent).toBe(text);
      expect(screen.queryByTestId('project-revert-org') !== null).toBe(
        overrides.orgSource === 'admin',
      );
      unmount();
    }
  });

  it('lists both repositories of a repos.json bundle (AC2.4.2)', async () => {
    const p = project({ repositories: ['github.com/acme/web', 'github.com/acme/api'] });
    fake.projects[p.projectKey] = p;
    openProject(p.projectKey);
    const list = await screen.findByTestId('project-repositories');
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['github.com/acme/web', 'github.com/acme/api']);
    expect(screen.getByTestId('project-sources').textContent).toContain('demo:orders — 주 출처');
  });

  it("shows the only team's summary with its first intents instead of a team list (AC2.4.3)", async () => {
    const p = project({
      repositories: [],
      spaces: [space('github.com/demo-platform/orders', 'default', 2)],
    });
    fake.projects[p.projectKey] = p;
    const only = p.spaces[0]!;
    fake.spaces[only.spaceKey] = {
      ...only,
      orgName: 'demo-platform',
      intents: summaries().slice(0, 2),
    };
    openProject(p.projectKey);
    const summary = await screen.findByTestId('project-space-summary');
    await waitFor(() =>
      expect(within(summary).getAllByTestId('u3-intent-name-link')).toHaveLength(2),
    );
    expect(within(summary).getByTestId('project-space-detail-link').getAttribute('href')).toBe(
      `/spaces/${encodeURIComponent(only.spaceKey)}`,
    );
    expect(screen.queryByTestId('project-space-table')).toBeNull();
    expect(screen.getByTestId('project-no-repositories').textContent).toBe('저장소 주소 없음');
  });

  it('says the project has no teams yet (BR20.1)', async () => {
    const p = project({ spaces: [] });
    fake.projects[p.projectKey] = p;
    openProject(p.projectKey);
    // U46 (BR461.1): the sentence is the empty-state kit's title now.
    const empty = await screen.findByTestId('project-no-spaces');
    expect((await within(empty).findByTestId('empty-state-title')).textContent).toBe(
      '이 프로젝트에는 아직 팀이 없습니다',
    );
  });

  it('shows the project next to the team name so same-name teams stay apart (AC2.5.2)', async () => {
    const s = space('github.com/acme/api', 'default');
    fake.spaces[s.spaceKey] = { ...s, orgName: 'acme', intents: summaries().slice(0, 1) };
    renderApp(`/spaces/${encodeURIComponent(s.spaceKey)}`);
    expect((await screen.findByTestId('space-title')).textContent).toBe('default (api)');
    expect(screen.getByTestId('space-org').textContent).toContain('acme');
    expect(screen.getByTestId('explorer-breadcrumbs').textContent).toMatch(
      /대시보드.*acme.*api.*default/,
    );
  });

  it('says the team has no intents yet (AC2.5.3, NFR10.5)', async () => {
    const s = space('github.com/acme/api', 'empty', 0);
    fake.spaces[s.spaceKey] = { ...s, orgName: 'acme', intents: [] };
    renderApp(`/spaces/${encodeURIComponent(s.spaceKey)}`);
    // U28 (BR263.2): the empty-state kit, with today's wording as its title.
    const empty = await screen.findByTestId('space-empty');
    expect((await within(empty).findByTestId('empty-state-title')).textContent).toBe(
      '이 팀에는 아직 인텐트가 없습니다',
    );
    renderApp(`/spaces/${encodeURIComponent('nope/x')}`);
    expect((await screen.findAllByTestId('u3-not-found')).length).toBeGreaterThan(0);
  });
});
