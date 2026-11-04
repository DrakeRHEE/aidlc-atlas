// Organization assignment screens (W13; BR16.3-BR16.5, AC2.3.3).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, project, type FakeU3 } from './helpers.ts';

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

const SANDBOX = 'path:/work/sandbox';
const puts = () =>
  fake.sent.filter((s) => s.method === 'PUT' && s.path === '/org-assignments').map((s) => s.body);

describe('organization assignment', () => {
  it('assigns an existing organization or a new name from the change dialog (BR16.3)', async () => {
    const user = userEvent.setup();
    fake.projects[SANDBOX] = project({
      projectKey: SANDBOX,
      name: 'sandbox',
      orgKey: 'unassigned',
      unassignedReason: 'no-remote',
      orgName: '미분류',
      repositories: [],
    });
    renderApp(`/projects/${encodeURIComponent(SANDBOX)}`);
    await user.click(await screen.findByTestId('project-change-org'));
    const modal = await screen.findByTestId('u3-change-modal');
    await user.click(within(screen.getByTestId('u3-change-org')).getByRole('button'));
    // Only real organizations are offered, never the unassigned group.
    expect(await screen.findAllByRole('option')).toHaveLength(2);
    expect(screen.getByRole('option', { name: 'demo-platform' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: '미분류' })).toBeNull();
    await user.click(screen.getByRole('option', { name: 'demo-data' }));
    await user.click(screen.getByTestId('u3-change-save'));
    await waitFor(() =>
      expect(puts()).toEqual([{ projectKey: SANDBOX, orgKey: 'github.com/demo-data' }]),
    );
    await user.click(await screen.findByTestId('project-change-org'));
    await user.click(
      within(await screen.findByTestId('u3-change-modal')).getByLabelText('새 조직 이름'),
    );
    await user.type(
      within(screen.getByTestId('u3-change-name')).getByRole('textbox'),
      'Platform Team',
    );
    await user.click(screen.getByTestId('u3-change-save'));
    await waitFor(() => expect(puts()).toHaveLength(2));
    expect(puts()[1]).toEqual({ projectKey: SANDBOX, orgName: 'Platform Team' });
    expect(modal).toBeTruthy();
  });

  it('reverts an administrator assignment to the automatic organization (BR16.4)', async () => {
    const user = userEvent.setup();
    const key = 'github.com/demo-platform/orders';
    fake.projects[key] = project({
      orgSource: 'admin',
      orgKey: 'admin/commerce',
      orgName: 'Commerce',
    });
    renderApp(`/projects/${encodeURIComponent(key)}`);
    await user.click(await screen.findByTestId('project-revert-org'));
    await waitFor(() =>
      expect(fake.sent).toContainEqual({
        method: 'DELETE',
        path: `/org-assignments/${encodeURIComponent(key)}`,
        body: undefined,
      }),
    );
  });

  it('marks assignments of projects that are not in the records read now, and removes them (BR16.5)', async () => {
    const user = userEvent.setup();
    fake.assignments = [
      {
        projectKey: 'path:/work/gone',
        orgKey: 'admin/old',
        orgName: 'Old',
        assignedAt: '2026-11-01T00:00:00.000Z',
        inSnapshot: false,
      },
      {
        projectKey: SANDBOX,
        orgKey: 'admin/new',
        orgName: 'New',
        assignedAt: '2026-11-02T00:00:00.000Z',
        inSnapshot: true,
      },
    ];
    renderApp('/settings/orgs');
    const list = await screen.findByTestId('orgs-assignments');
    await waitFor(() =>
      expect(within(list).getAllByTestId('orgs-not-in-snapshot')).toHaveLength(1),
    );
    expect(within(list).getByTestId('orgs-not-in-snapshot').textContent).toContain(
      '지금 읽은 기록에 없는 프로젝트',
    );
    await user.click(within(list).getByTestId('orgs-remove'));
    await waitFor(() =>
      expect(fake.sent).toContainEqual({
        method: 'DELETE',
        path: `/org-assignments/${encodeURIComponent('path:/work/gone')}`,
        body: undefined,
      }),
    );
    expect(within(list).getAllByTestId('orgs-revert')).toHaveLength(1);
  });
});
