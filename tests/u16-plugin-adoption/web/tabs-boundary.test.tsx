// The lazy tab boundary (NFR10.161, NFR9.161, performance-design.md section 2): while the
// `governance-plugins` chunk loads the place says so, a chunk that fails leaves the rest of the
// screen standing and offers a retry, and the retry draws the body. The loader is injected, so
// no real chunk is needed (the U19 ExplorerPanelBoundary way).
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import { PluginsTabsBoundary } from '../../../src/web/u6-governance/PluginsTabsBoundary.tsx';
import { renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';

const location = { tab: 'aidlc' as const, page: 1 };

const renderBoundary = (load: () => Promise<{ default: () => React.ReactElement }>) =>
  renderWithCatalog(
    <ShellProvider registrations={loadRegistrations()} lang="ko" onLangChange={() => undefined}>
      <PluginsTabsBoundary
        tab="aidlc"
        location={location}
        load={load as unknown as Parameters<typeof PluginsTabsBoundary>[0]['load']}
      />
    </ShellProvider>,
  );

describe('U16 plugin tab boundary', () => {
  it('says the tab is loading, then draws the body', async () => {
    let release: (() => void) | null = null;
    const load = () =>
      new Promise<{ default: () => React.ReactElement }>((resolve) => {
        release = () => resolve({ default: () => <div data-testid="u16-body">본문</div> });
      });
    renderBoundary(load);
    expect(screen.getByTestId('u6-plugins-tabs-loading').textContent).toBe(
      '탭 내용을 불러오는 중…',
    );
    expect(screen.getByTestId('u6-plugins-tabs-loading').getAttribute('aria-live')).toBe('polite');
    release!();
    expect(await screen.findByTestId('u16-body')).toBeTruthy();
  });

  it('keeps a failed chunk inside the tab body and retries it', async () => {
    const user = userEvent.setup();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let attempt = 0;
    const load = () => {
      attempt += 1;
      return attempt === 1
        ? Promise.reject(new Error('network'))
        : Promise.resolve({ default: () => <div data-testid="u16-body">본문</div> });
    };
    renderBoundary(load);
    const failed = await screen.findByTestId('u6-plugins-tabs-failed');
    expect(failed.textContent).toBe('탭 내용을 불러오지 못했습니다');
    // The frame around the body is still there.
    expect(screen.getByTestId('u6-plugins-tabs-root')).toBeTruthy();
    expect(error).toHaveBeenCalledWith('u16-plugins-tabs-failed', 'Error');
    await user.click(screen.getByTestId('u6-plugins-tabs-retry'));
    await waitFor(async () => expect(await screen.findByTestId('u16-body')).toBeTruthy());
    expect(attempt).toBe(2);
    error.mockRestore();
  });
});
