// U13 report chart words (BR96.3, BR97.2, NFR3.42), Korean and English. They travel in the lazy
// `report-charts` chunk, not in the first-screen bundle (BR98.1: the entry grew more than 3 KB
// with them in the U8 registration); ChartMessages adds them to the shell catalog for the chart
// components only. Keys start with 'u8.' like the U8 registration's own.
import { createElement, useContext, useMemo, type ReactNode } from 'react';
import { CatalogContext } from '../app-shell/messages.ts';
import type { Lang, MessageBundle } from '../app-shell/registry.ts';
import { useShell } from '../app-shell/shell-context.tsx';

const ko: MessageBundle = {
  'u8.trend.title': '직전 기간 대비',
  'u8.trend.prefixWeek': '전주 대비',
  'u8.trend.prefixDays': '직전 {n}일 대비',
  'u8.trend.new': '새로 생김',
  'u8.trend.same': '변화 없음',
  'u8.trend.noData': '직전 자료 없음',
  'u8.trend.none': '—',
  'u8.trend.unpriced': '(일부 금액 모름)',
  'u8.trend.count': '{n}개',
  'u8.trend.decisions': '{n}건',
  'u8.trend.week': '{month}월 {day}일 주',
  'u8.trend.thisWeek': '이번 주, 진행 중',
  'u8.trend.cutWeek': '기간 끝에서 잘린 주',
  'u8.trend.spark': '{label}, 최근 8주: {values}',
  'u8.trend.noRecord': '기록 없음',
  'u8.heat.title': '요일·시간별 활동',
  'u8.heat.grid': '요일과 시간별 활동 수',
  'u8.heat.dayHeader': '요일',
  'u8.heat.day.0': '월요일',
  'u8.heat.day.1': '화요일',
  'u8.heat.day.2': '수요일',
  'u8.heat.day.3': '목요일',
  'u8.heat.day.4': '금요일',
  'u8.heat.day.5': '토요일',
  'u8.heat.day.6': '일요일',
  'u8.heat.cell': '{day} {hour}시 {count}건',
  'u8.heat.hour': '{hour}시',
  'u8.heat.humanOnly': '사람 활동만',
  'u8.heat.humanNote': '사람 활동 = 사람이 한 결정',
  'u8.heat.loading': '불러오는 중',
  'u8.heat.failed': '불러오지 못함',
  'u8.heat.humanTotal': '사람 활동만 보는 중 — 합계 {count}건',
  'u8.heat.allTotal': '전체 활동 — 합계 {count}건',
  'u8.heat.empty': '이 기간에는 활동이 없습니다',
  'u8.heat.show': '표로 보기',
  'u8.heat.hide': '표 닫기',
};

const en: MessageBundle = {
  'u8.trend.title': 'Against the previous period',
  'u8.trend.prefixWeek': 'vs. the week before',
  'u8.trend.prefixDays': 'vs. the previous {n} days',
  'u8.trend.new': 'New',
  'u8.trend.same': 'No change',
  'u8.trend.noData': 'No earlier data',
  'u8.trend.none': '—',
  'u8.trend.unpriced': '(some amounts unknown)',
  'u8.trend.count': '{n}',
  'u8.trend.decisions': '{n}',
  'u8.trend.week': 'Week of {month}/{day}',
  'u8.trend.thisWeek': 'this week, in progress',
  'u8.trend.cutWeek': 'cut at the period end',
  'u8.trend.spark': '{label}, last 8 weeks: {values}',
  'u8.trend.noRecord': 'no record',
  'u8.heat.title': 'Activity by weekday and hour',
  'u8.heat.grid': 'Activity count by weekday and hour',
  'u8.heat.dayHeader': 'Weekday',
  'u8.heat.day.0': 'Monday',
  'u8.heat.day.1': 'Tuesday',
  'u8.heat.day.2': 'Wednesday',
  'u8.heat.day.3': 'Thursday',
  'u8.heat.day.4': 'Friday',
  'u8.heat.day.5': 'Saturday',
  'u8.heat.day.6': 'Sunday',
  'u8.heat.cell': '{day} {hour}:00, {count}',
  'u8.heat.hour': '{hour}:00',
  'u8.heat.humanOnly': 'Human activity only',
  'u8.heat.humanNote': 'Human activity = decisions people made',
  'u8.heat.loading': 'Loading',
  'u8.heat.failed': 'Could not load',
  'u8.heat.humanTotal': 'Showing human activity only — {count} in total',
  'u8.heat.allTotal': 'All activity — {count} in total',
  'u8.heat.empty': 'There is no activity in this period',
  'u8.heat.show': 'Show as table',
  'u8.heat.hide': 'Hide table',
};

export const U8_CHART_MESSAGES: Readonly<Record<Lang, MessageBundle>> = { ko, en };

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
