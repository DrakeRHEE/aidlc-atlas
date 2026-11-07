// U19 lazy place of the explorer detail panel (performance-design.md section 1, NFR10.191):
// only this wrapper is in the first-screen bundle; the `explorer-panel` chunk loads with a
// fixed import() path when the split panel draws it (the LazyCostCharts / ChartBoundary way).
// While it loads, the place says so (aria-live); when the chunk fails, only this place shows
// the failure with a retry - the tree and the list stay (NFR9.191). The root carries the F6
// focus anchor (BR120.2): ExplorerPage moves the focus here from the tree.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { useT } from '../app-shell/messages.ts';

const loadPanel = () => import('./ExplorerDetailPanel.tsx');

class PanelBoundary extends Component<
  { fallback: (retry: () => void) => ReactNode; onRetry(): void; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    // The error name only, never content (the NFR6.42 rule of the chart boundary).
    console.error('u19-panel-failed', error instanceof Error ? error.name : 'unknown');
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback(() => {
      this.props.onRetry();
      this.setState({ failed: false });
    });
  }
}

export interface ExplorerPanelBoundaryProps {
  /** The chunk loader (tests give a failing one); default the real import(). */
  readonly load?: typeof loadPanel;
}

export function ExplorerPanelBoundary({ load = loadPanel }: ExplorerPanelBoundaryProps) {
  const t = useT();
  // A new lazy component per attempt: React.lazy keeps a failed import.
  const [Panel, setPanel] = useState(() => lazy(load));
  return (
    <div data-testid="explorer-panel-root" tabIndex={-1}>
      <PanelBoundary
        onRetry={() => setPanel(() => lazy(load))}
        fallback={(retry) => (
          <SpaceBetween size="xs" direction="horizontal">
            <Box data-testid="explorer-panel-failed">{t('u1.panel.chunkFailed')}</Box>
            <Button onClick={retry} data-testid="explorer-panel-retry">
              {t('u1.panel.retry')}
            </Button>
          </SpaceBetween>
        )}
      >
        <Suspense
          fallback={
            <Box aria-live="polite" data-testid="explorer-panel-loading">
              {t('u1.panel.loading')}
            </Box>
          }
        >
          <Panel />
        </Suspense>
      </PanelBoundary>
    </div>
  );
}
