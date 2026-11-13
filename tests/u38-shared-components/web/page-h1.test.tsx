// U38 one h1 in every state (BR381.2; NFR3.381, NFR3.387; security-design.md S9): the shared
// PageHeader is drawn apart from the table, so the trace list keeps exactly one h1 when its list
// request fails (only the error line is left) and the intent list keeps one h1 while its list is
// still loading (a request that never answers). The table header is an h2 in both screens.
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { fetchTraceList } from '../../../src/web/u9-traceability/api.ts';
import { env, failure, listRow, shellHandlers } from '../../u9-traceability/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});
vi.mock('../../../src/web/u9-traceability/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/u9-traceability/api.ts')>();
  return { ...actual, fetchTrace: vi.fn(), fetchTraceNodes: vi.fn(), fetchTraceList: vi.fn() };
});

let pendingIntents = false;

beforeEach(() => {
  pendingIntents = false;
  const handlers = shellHandlers({ snapshotId: 'snap-1' });
  vi.mocked(apiGet).mockImplementation((async (path: string) => {
    // The intent list request never answers while pendingIntents is set (the loading state).
    if (pendingIntents && path.startsWith('/intents?')) return new Promise<never>(() => {});
    return handlers.apiGet(path);
  }) as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  vi.mocked(fetchTraceList).mockReset();
});

const h1s = () => screen.getAllByRole('heading', { level: 1 });

describe('one h1 in the error and loading states (S9, NFR3.387)', () => {
  it('keeps one h1 on the trace list when its list request fails', async () => {
    vi.mocked(fetchTraceList).mockRejectedValue(failure());
    window.history.pushState(null, '', '/trace');
    render(<App registrations={loadRegistrations()} />);
    await screen.findByTestId('u9-list-error');
    expect(h1s()).toHaveLength(1);
    expect(h1s()[0]!.textContent).toContain('추적');
    expect(screen.queryByTestId('u9-list-table')).toBeNull();
  });

  it('keeps one h1 on the intent list while the list is still loading', async () => {
    pendingIntents = true;
    window.history.pushState(null, '', '/intents');
    render(<App registrations={loadRegistrations()} />);
    const list = await screen.findByTestId('u3-intent-list');
    expect(list.getAttribute('aria-busy')).toBe('true');
    expect(h1s()).toHaveLength(1);
    expect(h1s()[0]!.textContent).toBe('인텐트 목록');
  });

  it('heads the trace table with an h2 once the list is there', async () => {
    vi.mocked(fetchTraceList).mockResolvedValue(env([listRow()]));
    window.history.pushState(null, '', '/trace');
    render(<App registrations={loadRegistrations()} />);
    const table = await screen.findByTestId('u9-list-table');
    expect(within(table).getByRole('heading', { level: 2 }).textContent).toBe('인텐트별 추적 목록');
    expect(h1s()).toHaveLength(1);
  });
});
