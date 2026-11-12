// U30 (C58, BR303.1, NFR2.302): the one lazy chunk place. It replaces the U5 LazyCostCharts and
// U8 ReportChartsSlot twins with the same behaviour: while the chunk loads, the place says so
// (aria-live polite) with its loading test id; when the chunk or the drawing fails, only this
// place shows its failure text with a [retry] button, and [retry] makes a new lazy component
// (React.lazy keeps a failed import) so the chunk loads again. Each place has its own
// boundary, so one failing place leaves the rest of the screen as it is.
// The caller keeps its fixed import() path (so the chunk name stays), its message texts, its
// test ids and its console name; the console gets that name and the error name only, never
// content (NFR2.302).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { Component, lazy, Suspense, useState, type ComponentType, type ReactNode } from 'react';

interface BoundaryProps {
  readonly errorLog: string;
  readonly fallback: (retry: () => void) => ReactNode;
  onRetry(): void;
  readonly children: ReactNode;
}

class PlaceBoundary extends Component<BoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    // NFR2.302: the place's name and the error name only, never content.
    console.error(this.props.errorLog, error instanceof Error ? error.name : 'unknown');
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback(() => {
      this.props.onRetry();
      this.setState({ failed: false });
    });
  }
}

export interface LazyPlaceProps<P extends object> {
  /** The chunk loader: a fixed import() path of the caller (tests give a failing one). */
  readonly load: () => Promise<{ default: ComponentType<P> }>;
  /** The caller's own message texts (already in the screen language). */
  readonly texts: { readonly loading: string; readonly failed: string; readonly retry: string };
  readonly testIds: { readonly loading: string; readonly failed: string };
  /** The console name of a drawing or chunk failure. */
  readonly errorLog: string;
  /** Passed to the loaded component as they are. */
  readonly props: P;
}

export function LazyPlace<P extends object>({
  load,
  texts,
  testIds,
  errorLog,
  props,
}: LazyPlaceProps<P>) {
  // A new lazy component per attempt: React.lazy keeps a failed import.
  const [Loaded, setLoaded] = useState(() => lazy(load));
  const Drawn = Loaded as unknown as ComponentType<P>;
  return (
    <PlaceBoundary
      errorLog={errorLog}
      onRetry={() => setLoaded(() => lazy(load))}
      fallback={(retry) => (
        <SpaceBetween size="xs" direction="horizontal">
          <Box data-testid={testIds.failed}>{texts.failed}</Box>
          <Button onClick={retry}>{texts.retry}</Button>
        </SpaceBetween>
      )}
    >
      <Suspense
        fallback={
          <Box aria-live="polite" data-testid={testIds.loading}>
            {texts.loading}
          </Box>
        }
      >
        <Drawn {...props} />
      </Suspense>
    </PlaceBoundary>
  );
}
