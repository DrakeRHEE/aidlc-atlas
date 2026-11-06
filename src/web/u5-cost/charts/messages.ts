// U13 cost chart words (BR95.2-BR95.4, NFR3.42), Korean and English. They travel in the lazy
// `cost-charts` chunk, not in the first-screen bundle (BR98.1: the entry grew more than 3 KB
// with them in the U5 registration); ChartMessages adds them to the shell catalog for the
// chart components only. Keys start with 'u5.charts.' like the U5 registration's own.
import { createElement, useContext, useMemo, type ReactNode } from 'react';
import { CatalogContext } from '../../app-shell/messages.ts';
import type { Lang, MessageBundle } from '../../app-shell/registry.ts';
import { useShell } from '../../app-shell/shell-context.tsx';

const ko: MessageBundle = {
  'u5.charts.unpricedOnly': '이 기간의 비용 {count}건은 금액을 알 수 없습니다',
  'u5.charts.label': '{title}, 합계 {total}',
  'u5.charts.center': '합계(추정)',
  'u5.charts.other': '기타',
  'u5.charts.segment': '{name} {amount}, {percent}%',
  'u5.charts.diffBoth': '금액을 모르는 항목 {count}개와 반올림 차이 {amount}는 표에만 있습니다',
  'u5.charts.diffUnknown': '금액을 모르는 항목 {count}개는 표에만 있습니다',
  'u5.charts.diffRounding': '반올림 차이 {amount}는 표에만 있습니다',
  'u5.charts.daily': '날짜별 비용',
  'u5.charts.unknown': '(금액 모름 {count})',
  'u5.charts.clipped': '최근 366일만 보입니다',
  'u5.charts.date': '{month}월 {day}일',
  'u5.charts.show': '표로 보기',
  'u5.charts.hide': '표 닫기',
  'u5.charts.col.date': '날짜',
  'u5.charts.col.amount': '금액',
  'u5.charts.col.unknown': '금액 모름',
  'u5.charts.col.share': '비중',
  'u5.charts.legend': '범례',
  'u5.charts.dismiss': '닫기',
};

const en: MessageBundle = {
  'u5.charts.unpricedOnly': 'The amount of the {count} costs in this period is unknown',
  'u5.charts.label': '{title}, total {total}',
  'u5.charts.center': 'Total (estimate)',
  'u5.charts.other': 'Other',
  'u5.charts.segment': '{name} {amount}, {percent}%',
  'u5.charts.diffBoth':
    '{count} items without a known amount and a rounding difference of {amount} are in the table only',
  'u5.charts.diffUnknown': '{count} items without a known amount are in the table only',
  'u5.charts.diffRounding': 'A rounding difference of {amount} is in the table only',
  'u5.charts.daily': 'Cost by day',
  'u5.charts.unknown': '({count} unknown)',
  'u5.charts.clipped': 'Only the last 366 days are shown',
  'u5.charts.date': '{month}/{day}',
  'u5.charts.show': 'Show as table',
  'u5.charts.hide': 'Hide table',
  'u5.charts.col.date': 'Date',
  'u5.charts.col.amount': 'Amount',
  'u5.charts.col.unknown': 'Unknown amount',
  'u5.charts.col.share': 'Share',
  'u5.charts.legend': 'Legend',
  'u5.charts.dismiss': 'Close',
};

export const U5_CHART_MESSAGES: Readonly<Record<Lang, MessageBundle>> = { ko, en };

/** The shell catalog plus the chart words (Korean fills a key English lacks, as buildCatalog). */
export function ChartMessages({ children }: { children: ReactNode }) {
  const catalog = useContext(CatalogContext);
  const { lang } = useShell();
  const merged = useMemo(
    () => ({ ...catalog, ...ko, ...(lang === 'en' ? en : {}) }),
    [catalog, lang],
  );
  return createElement(CatalogContext.Provider, { value: merged }, children);
}
