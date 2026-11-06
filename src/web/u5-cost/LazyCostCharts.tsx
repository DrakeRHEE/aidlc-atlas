// U13 lazy place of the cost charts (BR98.1, reliability-design.md section 2, NFR6.42): only
// this shell is in the first-screen bundle; the `cost-charts` chunk (Cloudscape PieChart and
// LineChart) loads with a fixed import() path when the cost screen draws it. While it loads,
// the place says so (aria-live); when the chunk or the drawing fails, only this place shows
// "불러오지 못함" with [다시 시도], which loads the chunk again. The tables below stay as they are.
// TWIN FILE: src/web/u8-reports-analytics/ReportChartsSlot.tsx must stay identical to this one
// apart from the chunk path, the props and the message keys (the U5 / U8 screen lint boundary
// forbids sharing one file); change both together.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import type { CostLevel, CostPeriod, CostSummary } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';

const loadCharts = () => import('./charts/CostCharts.tsx');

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

export interface LazyCostChartsProps {
  readonly summary: CostSummary;
  readonly level: CostLevel;
  readonly scopeKey?: string | undefined;
  readonly period: CostPeriod;
  /** The chunk loader (tests give a failing one); default the real import(). */
  readonly load?: typeof loadCharts;
}

export function LazyCostCharts({ load = loadCharts, ...props }: LazyCostChartsProps) {
  const t = useT();
  // A new lazy component per attempt: React.lazy keeps a failed import.
  const [Charts, setCharts] = useState(() => lazy(load));
  return (
    <ChartBoundary
      onRetry={() => setCharts(() => lazy(load))}
      fallback={(retry) => (
        <SpaceBetween size="xs" direction="horizontal">
          <Box data-testid="u5-charts-failed">{t('u5.charts.failed')}</Box>
          <Button onClick={retry}>{t('u5.charts.retry')}</Button>
        </SpaceBetween>
      )}
    >
      <Suspense
        fallback={
          <Box aria-live="polite" data-testid="u5-charts-loading">
            {t('u5.charts.loading')}
          </Box>
        }
      >
        <Charts {...props} />
      </Suspense>
    </ChartBoundary>
  );
}
