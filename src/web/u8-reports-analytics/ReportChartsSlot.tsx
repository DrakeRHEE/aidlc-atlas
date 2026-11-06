// U13 lazy place of the report charts (BR98.1, reliability-design.md section 2, NFR6.42): only
// this shell is in the first-screen bundle; the `report-charts` chunk (change lines,
// sparklines, heatmap) loads with a fixed import() path when the summary tab draws it. While it
// loads, the place says so (aria-live); when the chunk or the drawing fails, only this place
// shows "불러오지 못함" with [다시 시도], which loads the chunk again.
// TWIN FILE: src/web/u5-cost/LazyCostCharts.tsx must stay identical to this one apart from the
// chunk path, the props and the message keys (the U5 / U8 screen lint boundary forbids sharing
// one file); change both together.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import type { DateRange } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';

const loadCharts = () => import('./ReportCharts.tsx');

class ChartBoundary extends Component<
  { fallback: (retry: () => void) => ReactNode; onRetry(): void; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    // NFR6.42: the error name only, never content.
    console.error('u13-charts-failed', error instanceof Error ? error.name : 'unknown');
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback(() => {
      this.props.onRetry();
      this.setState({ failed: false });
    });
  }
}

export interface ReportChartsSlotProps {
  readonly period: DateRange;
  readonly timeZone: string;
  /** The chunk loader (tests give a failing one); default the real import(). */
  readonly load?: typeof loadCharts;
}

export function ReportChartsSlot({ load = loadCharts, ...props }: ReportChartsSlotProps) {
  const t = useT();
  // A new lazy component per attempt: React.lazy keeps a failed import.
  const [Charts, setCharts] = useState(() => lazy(load));
  return (
    <ChartBoundary
      onRetry={() => setCharts(() => lazy(load))}
      fallback={(retry) => (
        <SpaceBetween size="xs" direction="horizontal">
          <Box data-testid="u8-charts-failed">{t('u8.error')}</Box>
          <Button onClick={retry}>{t('u8.retry')}</Button>
        </SpaceBetween>
      )}
    >
      <Suspense
        fallback={
          <Box aria-live="polite" data-testid="u8-charts-loading">
            {t('u8.loading')}
          </Box>
        }
      >
        <Charts {...props} />
      </Suspense>
    </ChartBoundary>
  );
}
