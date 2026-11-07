// Explorer tree and breadcrumb (US2.2 AC2.2.1, BR5.1, BR5.3).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { demoData, fakeApi, org, project, space } from './helpers/fake-api.ts';
import { renderApp } from './helpers/render.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

const mockedGet = vi.mocked(apiGet);
let api: ReturnType<typeof fakeApi>;

function useData(data = demoData()) {
  api = fakeApi(data);
  mockedGet.mockImplementation(api.apiGet as typeof apiGet);
}

const tree = () => screen.getByTestId('explorer-tree');
const treeLinks = (testId: string) =>
  within(tree())
    .queryAllByTestId(testId)
    .map((el) => el.textContent);
const crumbs = () => screen.getByTestId('explorer-breadcrumbs').textContent ?? '';
const rowNames = () => screen.queryAllByTestId('intent-list-name-link').map((el) => el.textContent);

beforeEach(() => {
  useData();
});

describe('explorer tree', () => {
  it('sorts organizations by name ignoring case and keeps unassigned last (BR5.1)', async () => {
    const data = demoData();
    const zeta = org('github.com/zeta', 'zeta');
    const alpha = org('github.com/Alpha', 'Alpha');
    data.orgs = [data.orgs[0]!, zeta, ...data.orgs.slice(1), alpha];
    useData(data);
    renderApp();
    await waitFor(() => expect(treeLinks('explorer-tree-org-link')).toHaveLength(5));
    expect(treeLinks('explorer-tree-org-link')).toEqual([
      'Alpha',
      'demo-data',
      'demo-platform',
      'zeta',
      '미분류',
    ]);
  });

  it('narrows the list and adds one breadcrumb step when an organization is chosen (AC2.2.1)', async () => {
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(rowNames()).toHaveLength(6));
    expect(crumbs()).toContain('전체');
    await user.click(within(tree()).getByText('demo-platform'));
    await waitFor(() => expect(rowNames()).toHaveLength(3));
    expect(crumbs()).toMatch(/전체.*demo-platform/);
    expect(window.location.search).toBe(
      `?orgKey=${encodeURIComponent('github.com/demo-platform')}`,
    );
    expect(treeLinks('explorer-tree-project-link')).toEqual(['orders']);
  });

  it('grows the breadcrumb one step per project and team and narrows the list each time', async () => {
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(treeLinks('explorer-tree-org-link')).toHaveLength(3));
    await user.click(within(tree()).getByText('demo-platform'));
    await user.click(await within(tree()).findByText('orders'));
    await waitFor(() => expect(crumbs()).toMatch(/전체.*demo-platform.*orders/));
    expect(treeLinks('explorer-tree-space-link')).toEqual(['default', 'payments']);
    await user.click(within(tree()).getByText('payments'));
    await waitFor(() => expect(rowNames()).toEqual(['refund-automation']));
    expect(crumbs()).toMatch(/전체.*demo-platform.*orders.*payments/);
    // U19: the team's panel lists the same intent, so the click targets the body list.
    await user.click(within(screen.getByTestId('intent-list')).getByText('refund-automation'));
    await waitFor(() => expect(screen.getByTestId('intent-detail-header')).toBeTruthy());
    expect(crumbs()).toMatch(/전체.*demo-platform.*orders.*payments.*refund-automation/);
  });

  it('returns to an earlier scope when an earlier breadcrumb step is chosen', async () => {
    const user = userEvent.setup();
    const sandbox = 'path:/work/sandbox';
    renderApp(
      `/explore?orgKey=unassigned&projectKey=${encodeURIComponent(sandbox)}&spaceKey=${encodeURIComponent(`${sandbox}/default`)}`,
    );
    await waitFor(() => expect(rowNames()).toEqual(['prompt-playground']));
    expect(crumbs()).toMatch(/전체.*미분류.*sandbox.*default/);
    const breadcrumbs = screen.getByTestId('explorer-breadcrumbs');
    await user.click(within(breadcrumbs).getAllByText('전체')[0]!);
    await waitFor(() => expect(rowNames()).toHaveLength(6));
    expect(window.location.search).toBe('');
    expect(crumbs()).not.toContain('sandbox');
  });

  it('lists projects and teams of an expanded organization by name and can collapse it', async () => {
    const user = userEvent.setup();
    const data = demoData();
    const platform = data.orgs.find((o) => o.orgKey === 'github.com/demo-platform')!;
    const web = project(platform.orgKey, 'github.com/demo-platform/Web', 'Web');
    data.projects.push(web);
    data.spaces.push(space(web, 'zulu'), space(web, 'Alpha'));
    useData(data);
    renderApp(`/explore?orgKey=${encodeURIComponent(platform.orgKey)}`);
    await waitFor(() => expect(treeLinks('explorer-tree-project-link')).toEqual(['orders', 'Web']));
    await user.click(within(tree()).getByText('Web'));
    await waitFor(() => expect(treeLinks('explorer-tree-space-link')).toEqual(['Alpha', 'zulu']));
    await user.click(within(tree()).getByRole('button', { name: '접기 demo-platform' }));
    await waitFor(() => expect(treeLinks('explorer-tree-project-link')).toEqual([]));
    await user.click(within(tree()).getByRole('button', { name: '펼치기 demo-platform' }));
    await waitFor(() => expect(treeLinks('explorer-tree-project-link')).toEqual(['orders', 'Web']));
  });
});
