// U13 lazy place of the cost charts (BR98.1, reliability-design.md section 2, NFR6.42): only
// this shell is in the first-screen bundle; the `cost-charts` chunk (Cloudscape PieChart and
// LineChart) loads with a fixed import() path when the cost screen draws it. While it loads,
// the place says so (aria-live); when the chunk or the drawing fails, only this place shows
// "불러오지 못함" with [다시 시도], which loads the chunk again. The tables below stay as they are.
// U30 (BR303.1): the shared app-shell LazyPlace draws the place; this file keeps the chunk path
// (so the chunk name stays), the U5 message keys, the test ids and the console name.
import type { CostLevel, CostPeriod, CostSummary } from '../../shared/contracts/index.ts';
import { LazyPlace } from '../app-shell/LazyPlace.tsx';
import { useT } from '../app-shell/messages.ts';

const loadCharts = () => import('./charts/CostCharts.tsx');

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
  return (
    <LazyPlace
      load={load}
      texts={{
        loading: t('u5.charts.loading'),
        failed: t('u5.charts.failed'),
        retry: t('u5.charts.retry'),
      }}
      testIds={{ loading: 'u5-charts-loading', failed: 'u5-charts-failed' }}
      errorLog="u13-charts-failed"
      props={props}
    />
  );
}
