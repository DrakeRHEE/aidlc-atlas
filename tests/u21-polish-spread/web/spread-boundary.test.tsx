// U21 lazy boundary of the spread tab (NFR10.211, performance-design.md section 3): while the
// `plugin-spread` chunk loads the place says so (aria-live), a failed chunk stays inside the
// tab body with a retry, and the retry draws the table. The loader is injected (the U16
// PluginsTabsBoundary way), so no real chunk is needed.
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import { SpreadTabBoundary } from '../../../src/web/u8-reports-analytics/SpreadTabBoundary.tsx';
import { renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';

const DATA = { rows: [] };

const renderBoundary = (load: () => Promise<{ default: () => React.ReactElement }>) =>
  renderWithCatalog(
    <ShellProvider registrations={loadRegistrations()} lang="ko" onLangChange={() => undefined}>
      <SpreadTabBoundary
        data={DATA}
        load={load as unknown as Parameters<typeof SpreadTabBoundary>[0]['load']}
      />
    </ShellProvider>,
  );

describe('U21 spread tab boundary', () => {
  it('says the tab is loading, then draws the body', async () => {
    let release: (() => void) | null = null;
    const load = () =>
      new Promise<{ default: () => React.ReactElement }>((resolve) => {
        release = () => resolve({ default: () => <div data-testid="u21-body">본문</div> });
      });
    renderBoundary(load);
    expect(screen.getByTestId('u8-spread-loading').textContent).toBe('불러오는 중…');
    expect(screen.getByTestId('u8-spread-loading').getAttribute('aria-live')).toBe('polite');
    release!();
    expect(await screen.findByTestId('u21-body')).toBeTruthy();
  });

  it('keeps a failed chunk inside the tab body and retries it', async () => {
    const user = userEvent.setup();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let attempt = 0;
    const load = () => {
      attempt += 1;
      return attempt === 1
        ? Promise.reject(new Error('network'))
        : Promise.resolve({ default: () => <div data-testid="u21-body">본문</div> });
    };
    renderBoundary(load);
    const failed = await screen.findByTestId('u8-spread-failed');
    expect(failed.textContent).toBe('플러그인 확산 화면을 불러오지 못했습니다.');
    // The frame around the body is still there.
    expect(screen.getByTestId('u8-spread-root')).toBeTruthy();
    expect(error).toHaveBeenCalledWith('u8-spread-tab-failed', 'Error');
    await user.click(screen.getByTestId('u8-spread-retry'));
    await waitFor(async () => expect(await screen.findByTestId('u21-body')).toBeTruthy());
    expect(attempt).toBe(2);
    error.mockRestore();
  });
});
