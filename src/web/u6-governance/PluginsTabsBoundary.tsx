// U16 lazy place of the plugin-screen tab bodies (performance-design.md section 2, NFR10.161),
// the U19 ExplorerPanelBoundary way: only this wrapper is in the first-screen bundle; the
// `governance-plugins` chunk loads with a fixed import() when a tab is drawn. While it loads,
// the place says so (aria-live); when the chunk fails, only the tab body shows the failure with
// a retry - the tab frame, the breadcrumbs and the rest of the screen stay.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { useT } from '../app-shell/messages.ts';
import type { PluginsLocation, PluginsTab } from './paths.ts';

const loadTabs = () =>
  import('./plugins-tabs/index.tsx').then((module) => ({ default: module.PluginsTabBody }));

class TabsBoundary extends Component<
  { fallback: (retry: () => void) => ReactNode; onRetry(): void; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    // The error name only, never content (the NFR6.42 rule of the chart boundary).
    console.error('u16-plugins-tabs-failed', error instanceof Error ? error.name : 'unknown');
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback(() => {
      this.props.onRetry();
      this.setState({ failed: false });
    });
  }
}

export interface PluginsTabsBoundaryProps {
  readonly tab: PluginsTab;
  readonly location: PluginsLocation;
  /** The chunk loader (tests give a failing one); default the real import(). */
  readonly load?: typeof loadTabs;
}

export function PluginsTabsBoundary({ tab, location, load = loadTabs }: PluginsTabsBoundaryProps) {
  const t = useT();
  // A new lazy component per attempt: React.lazy keeps a failed import.
  const [Body, setBody] = useState(() => lazy(load));
  return (
    <div data-testid="u6-plugins-tabs-root">
      <TabsBoundary
        onRetry={() => setBody(() => lazy(load))}
        fallback={(retry) => (
          <SpaceBetween size="xs" direction="horizontal">
            <Box data-testid="u6-plugins-tabs-failed">{t('u6.tabs.failed')}</Box>
            <Button onClick={retry} data-testid="u6-plugins-tabs-retry">
              {t('u6.tabs.retry')}
            </Button>
          </SpaceBetween>
        )}
      >
        <Suspense
          fallback={
            // The live region is a plain element, so the announcement does not depend on how
            // Cloudscape's Box forwards attributes.
            <div aria-live="polite" data-testid="u6-plugins-tabs-loading">
              <Box>{t('u6.tabs.loading')}</Box>
            </div>
          }
        >
          <Body tab={tab} location={location} />
        </Suspense>
      </TabsBoundary>
    </div>
  );
}
