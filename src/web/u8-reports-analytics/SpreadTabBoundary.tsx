// U21 lazy place of the plugin-spread tab body (performance-design.md section 3, NFR10.211),
// the U16 PluginsTabsBoundary way: only this wrapper is in the first-screen bundle; the
// `plugin-spread` chunk loads with a fixed import() when the tab is drawn. While it loads, the
// place says so (aria-live); when the chunk fails, only the tab body shows the failure with a
// retry - the tab frame and the rest of the report screen stay.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import type { PluginSpreadAnalytics } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';

const loadTab = () =>
  import('./spread/index.tsx').then((module) => ({ default: module.PluginSpreadTab }));

class ChunkBoundary extends Component<
  { fallback: (retry: () => void) => ReactNode; onRetry(): void; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    // The error name only, never content (the NFR6.42 rule of the chart boundary).
    console.error('u8-spread-tab-failed', error instanceof Error ? error.name : 'unknown');
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback(() => {
      this.props.onRetry();
      this.setState({ failed: false });
    });
  }
}

export interface SpreadTabBoundaryProps {
  readonly data: PluginSpreadAnalytics;
  /** The chunk loader (tests give a failing one); default the real import(). */
  readonly load?: typeof loadTab;
}

export function SpreadTabBoundary({ data, load = loadTab }: SpreadTabBoundaryProps) {
  const t = useT();
  // A new lazy component per attempt: React.lazy keeps a failed import.
  const [Body, setBody] = useState(() => lazy(load));
  return (
    <div data-testid="u8-spread-root">
      <ChunkBoundary
        onRetry={() => setBody(() => lazy(load))}
        fallback={(retry) => (
          <SpaceBetween size="xs" direction="horizontal">
            <Box data-testid="u8-spread-failed">{t('u8.spread.failed')}</Box>
            <Button onClick={retry} data-testid="u8-spread-retry">
              {t('u8.retry')}
            </Button>
          </SpaceBetween>
        )}
      >
        <Suspense
          fallback={
            <div aria-live="polite" data-testid="u8-spread-loading">
              <Box>{t('u8.loading')}</Box>
            </div>
          }
        >
          <Body data={data} />
        </Suspense>
      </ChunkBoundary>
    </div>
  );
}
