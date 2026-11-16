// U13 lazy place of the cost charts (BR98.1, reliability-design.md section 2, NFR6.42): only
// this shell is in the first-screen bundle; the `cost-charts` chunk (Cloudscape PieChart and
// LineChart) loads with a fixed import() path when the cost screen draws it. While it loads,
// the place says so (aria-live); when the chunk or the drawing fails, only this place shows
// "불러오지 못함" with [다시 시도], which loads the chunk again. The tables below stay as they are.
// U30 (BR303.1): the shared app-shell LazyPlace draws the place; this file keeps the chunk path
// (so the chunk name stays), the U5 message keys, the test ids and the console name.
// U41 (BR414.1, NFR1.412; nfr-design/performance-design.md section 2): three places of the one
// chunk - the model donut view, the agent donut view and the whole daily cost container - each
// picking one named export. loadCostCharts() keeps the promise while it loads or after it loaded
// and forgets a failed one, so the chunk is fetched once and a [다시 시도] fetches it again. Each
// place has its own test ids (u5-chart-<view>-chunk-loading / -failed) and its own retry.
import type { ComponentType } from 'react';
import type { CostLevel, CostPeriod, CostSummary } from '../../shared/contracts/index.ts';
import { LazyPlace } from '../app-shell/LazyPlace.tsx';
import { useT } from '../app-shell/messages.ts';
import type { CostChartsProps } from './charts/CostCharts.tsx';

type CostChartsModule = typeof import('./charts/CostCharts.tsx');

let loaded: Promise<CostChartsModule> | null = null;

/** The cost-charts chunk, fetched once; a failure is forgotten so the next call fetches again. */
export function loadCostCharts(): Promise<CostChartsModule> {
  loaded ??= import('./charts/CostCharts.tsx').catch((err: unknown) => {
    loaded = null;
    throw err;
  });
  return loaded;
}

export type CostChartView = 'model' | 'agent' | 'daily';

const PICK: Readonly<
  Record<CostChartView, (m: CostChartsModule) => ComponentType<CostChartsProps>>
> = {
  model: (m) => m.ModelDonutView,
  agent: (m) => m.AgentDonutView,
  daily: (m) => m.DailyCostCard,
};

export interface LazyCostChartsProps {
  readonly view: CostChartView;
  readonly summary: CostSummary;
  readonly level: CostLevel;
  readonly scopeKey?: string | undefined;
  readonly period: CostPeriod;
  /** The chunk loader (tests give a failing or a never-ending one); default loadCostCharts. */
  readonly load?: () => Promise<CostChartsModule>;
}

export function LazyCostCharts({ view, load = loadCostCharts, ...props }: LazyCostChartsProps) {
  const t = useT();
  return (
    <LazyPlace<CostChartsProps>
      load={async () => ({ default: PICK[view](await load()) })}
      texts={{
        loading: t('u5.charts.loading'),
        failed: t('u5.charts.failed'),
        retry: t('u5.charts.retry'),
      }}
      testIds={{
        loading: `u5-chart-${view}-chunk-loading`,
        failed: `u5-chart-${view}-chunk-failed`,
      }}
      errorLog="u13-charts-failed"
      props={props}
    />
  );
}
