// U13 lazy place of the report charts (BR98.1, reliability-design.md section 2, NFR6.42): only
// this shell is in the first-screen bundle; the `report-charts` chunk (change lines,
// sparklines, heatmap) loads with a fixed import() path when the summary tab draws it. While it
// loads, the place says so (aria-live); when the chunk or the drawing fails, only this place
// shows "불러오지 못함" with [다시 시도], which loads the chunk again.
// U30 (BR303.1): the shared app-shell LazyPlace draws the place; this file keeps the chunk path
// (so the chunk name stays), the U8 message keys, the test ids and the console name.
import type { DateRange } from '../../shared/contracts/index.ts';
import { LazyPlace } from '../app-shell/LazyPlace.tsx';
import { useT } from '../app-shell/messages.ts';

const loadCharts = () => import('./ReportCharts.tsx');

export interface ReportChartsSlotProps {
  readonly period: DateRange;
  readonly timeZone: string;
  /** The chunk loader (tests give a failing one); default the real import(). */
  readonly load?: typeof loadCharts;
}

export function ReportChartsSlot({ load = loadCharts, ...props }: ReportChartsSlotProps) {
  const t = useT();
  return (
    <LazyPlace
      load={load}
      texts={{ loading: t('u8.loading'), failed: t('u8.error'), retry: t('u8.retry') }}
      testIds={{ loading: 'u8-charts-loading', failed: 'u8-charts-failed' }}
      errorLog="u13-charts-failed"
      props={props}
    />
  );
}
