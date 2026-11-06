# 단위 사이 최종 추적 — 가치 시각화 인텐트

> 입력: `aidlc engine sensor-traceability --stage build-and-test` 출력(이 단계에서 실행), U9~U14 단계별 `traceability.json`, `inception/requirements-analysis/requirements.md`(FR1~FR8, NFR1~NFR11), `inception/user-stories/stories.md`(인수 기준).

## 판정

**통과(pass true).** 요구사항·인수 기준 141개 모두 단위와 파일에 이어졌다. uncovered 0.

처음 실행에서는 넷이 이어지지 않았다. 이 단계에서 고쳤다.

- **AC1.5.3과 그것을 거치는 FR1.8·FR1.9:** "미룬 항목 처리됨 표시"는 인텐트를 마칠 때 하는 일이었다(BR94.2). 이 단계에서 `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`의 "요구사항 구현 추적 트리"를 처리됨으로 표시했다. U9 코드 생성 추적의 대상도 그 파일로 바꿨다.
- **NFR10:** U14 코드 생성 추적의 NFR10.51 대상이 파일이 아닌 글("code-summary.md 진입 묶음 절")이었다. 묶음 한도를 강제하는 `scripts/check-bundle.mjs`로 바꿨다.

## ID별 추적

열 설명:

- **거치는 것:** 상위 요구가 이어지는 인수 기준 또는 상세 NFR.
- **만든 단위·파일:** 인수 기준·상세 NFR을 만든 단위와 파일.

| ID | 이어짐 | 거치는 것 | 만든 단위·파일 |
|---|---|---|---|
| FR1.1 | 예 | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6 | — |
| FR1.2 | 예 | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.2.1, AC1.2.2, AC1.2.3, AC1.2.4, AC1.2.5, AC1.2.6, AC1.2.7, AC1.2.8, AC1.2.9 | — |
| FR1.3 | 예 | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6 | — |
| FR1.4 | 예 | AC1.2.1, AC1.2.2, AC1.2.3, AC1.2.4, AC1.2.5, AC1.2.6, AC1.2.7, AC1.2.8, AC1.2.9 | — |
| FR1.5 | 예 | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5, AC1.3.6, AC1.3.7, AC1.3.8 | — |
| FR1.6 | 예 | AC1.4.1, AC1.4.2, AC1.4.3 | — |
| FR1.7 | 예 | AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.4, AC1.3.5, AC1.3.6, AC1.3.7, AC1.3.8 | — |
| FR1.8 | 예 | AC1.5.1, AC1.5.2, AC1.5.3 | — |
| FR1.9 | 예 | AC1.5.1, AC1.5.2, AC1.5.3 | — |
| FR2.1 | 예 | AC2.1.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5, AC2.1.6, AC2.1.7, AC2.1.8, AC2.1.9 | — |
| FR2.2 | 예 | AC2.1.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5, AC2.1.6, AC2.1.7, AC2.1.8, AC2.1.9 | — |
| FR2.3 | 예 | AC2.2.1, AC2.2.3, AC2.2.2 | — |
| FR2.4 | 예 | AC2.3.1 | — |
| FR3.1 | 예 | AC3.1.1, AC3.1.2, AC3.1.3, AC3.1.4 | — |
| FR3.2 | 예 | AC3.2.1, AC3.2.2 | — |
| FR3.3 | 예 | AC3.1.1, AC3.1.2, AC3.1.3, AC3.1.4 | — |
| FR3.4 | 예 | AC3.1.1, AC3.1.2, AC3.1.3, AC3.1.4 | — |
| FR3.5 | 예 | AC3.2.1, AC3.2.2 | — |
| FR3.6 | 예 | AC3.1.1, AC3.1.2, AC3.1.3, AC3.1.4 | — |
| FR4.1 | 예 | AC4.1.1, AC4.1.2 | — |
| FR4.2 | 예 | AC4.2.1, AC4.2.2, AC4.2.3, AC4.2.4, AC4.2.5 | — |
| FR4.3 | 예 | AC4.2.1, AC4.2.2, AC4.2.3, AC4.2.4, AC4.2.5 | — |
| FR4.4 | 예 | AC4.2.1, AC4.2.2, AC4.2.3, AC4.2.4, AC4.2.5 | — |
| FR4.5 | 예 | AC4.2.1, AC4.2.2, AC4.2.3, AC4.2.4, AC4.2.5 | — |
| FR5.1 | 예 | AC5.1.1, AC5.1.2, AC5.1.3 | — |
| FR5.2 | 예 | AC5.1.1, AC5.1.2, AC5.1.3 | — |
| FR5.3 | 예 | AC5.2.1 | — |
| FR5.4 | 예 | AC5.1.1, AC5.1.2, AC5.1.3 | — |
| FR5.5 | 예 | AC5.3.1 | — |
| FR6.1 | 예 | AC6.1.1, AC6.1.2 | — |
| FR6.2 | 예 | AC6.2.1 | — |
| FR6.3 | 예 | AC6.3.1, AC6.3.2, AC6.3.3 | — |
| FR6.4 | 예 | AC6.4.1, AC6.4.2, AC6.4.3 | — |
| FR6.5 | 예 | AC6.1.1, AC6.1.2, AC6.4.1, AC6.4.2, AC6.4.3 | — |
| FR7.1 | 예 | AC7.1.1, AC7.1.2 | — |
| FR7.2 | 예 | AC7.2.1 | — |
| FR7.3 | 예 | AC7.4.1 | — |
| FR7.4 | 예 | AC7.1.1, AC7.1.2 | — |
| FR7.5 | 예 | AC7.3.1, AC7.3.2, AC7.3.3, AC7.3.4 | — |
| FR7.6 | 예 | AC7.3.1, AC7.3.2, AC7.3.3, AC7.3.4 | — |
| FR7.7 | 예 | AC7.3.1, AC7.3.2, AC7.3.3, AC7.3.4 | — |
| FR8.1 | 예 | AC8.1.1, AC8.1.2 | — |
| FR8.2 | 예 | AC8.2.1, AC8.2.2 | — |
| FR8.3 | 예 | AC8.2.1, AC8.2.2 | — |
| FR8.4 | 예 | AC8.3.1 | — |
| FR8.5 | 예 | AC8.1.1, AC8.1.2 | — |
| FR8.6 | 예 | AC8.4.1 | — |
| NFR1 | 예 | u11-intent-detail: NFR1.11, u11-intent-detail: NFR1.12, u11-intent-detail: NFR1.13, u11-intent-detail: NFR1.14, u11-intent-detail: NFR1.15, u12-dashboard-hero: NFR1.1, u12-dashboard-hero: NFR1.21, u12-dashboard-hero: NFR1.22, u12-dashboard-hero: NFR1.23, u12-dashboard-hero: NFR1.24, u12-dashboard-hero: NFR1.25, u12-dashboard-hero: NFR1.26, u12-dashboard-hero: NFR1.27, u12-dashboard-hero: NFR1.28, u12-dashboard-hero: NFR1.29, u13-cost-report-charts: NFR1.41, u13-cost-report-charts: NFR1.42, u13-c | N/A: u12-dashboard-hero: NFR1.1: U10 time-rules performance (kept by U10) |
| NFR2 | 예 | u10-visual-kit: NFR2.1, u10-visual-kit: NFR2.2, u10-visual-kit: NFR2.3, u11-intent-detail: NFR2.11, u11-intent-detail: NFR2.12, u11-intent-detail: NFR2.13, u12-dashboard-hero: NFR2.21, u12-dashboard-hero: NFR2.22, u12-dashboard-hero: NFR2.23, u12-dashboard-hero: NFR2.24, u12-dashboard-hero: NFR2.25, u13-cost-report-charts: NFR2.41, u13-cost-report-charts: NFR2.42, u13-cost-report-charts: NFR2.43, u13-cost-report-charts: NFR2.44, u13-cost-report-charts: NFR2.45, u14-polish-fixes: NFR2.51, u14-pol | — |
| NFR3 | 예 | u13-cost-report-charts: NFR3.41, u13-cost-report-charts: NFR3.42, u14-polish-fixes: NFR3.51, u14-polish-fixes: NFR3.52 | — |
| NFR4 | 예 | u10-visual-kit: NFR4.1, u11-intent-detail: NFR4.11, u12-dashboard-hero: NFR4.21, u13-cost-report-charts: NFR4.41, u14-polish-fixes: NFR4.51, u9-traceability: NFR4.31 | — |
| NFR5 | 예 | u10-visual-kit: NFR5.1, u11-intent-detail: NFR5.11, u12-dashboard-hero: NFR5.21, u13-cost-report-charts: NFR5.41, u14-polish-fixes: NFR5.51, u9-traceability: NFR5.31 | — |
| NFR6 | 예 | u10-visual-kit: NFR6.1, u11-intent-detail: NFR6.11, u12-dashboard-hero: NFR6.26, u12-dashboard-hero: NFR6.21, u12-dashboard-hero: NFR6.22, u12-dashboard-hero: NFR6.23, u12-dashboard-hero: NFR6.24, u13-cost-report-charts: NFR6.41, u13-cost-report-charts: NFR6.42, u13-cost-report-charts: NFR6.43, u13-cost-report-charts: NFR6.44, u14-polish-fixes: NFR6.51, u14-polish-fixes: NFR6.52, u9-traceability: NFR6.31, u9-traceability: NFR6.32, u9-traceability: NFR6.33, u9-traceability: NFR6.34, u9-traceabili | — |
| NFR7 | 예 | u11-intent-detail: NFR7.11, u11-intent-detail: NFR7.12, u12-dashboard-hero: NFR7.21, u12-dashboard-hero: NFR7.22, u13-cost-report-charts: NFR7.41, u14-polish-fixes: NFR7.51, u14-polish-fixes: NFR7.52, u9-traceability: NFR7.31, u9-traceability: NFR7.32 | — |
| NFR8 | 예 | u12-dashboard-hero: NFR8.22, u13-cost-report-charts: NFR8.41, u13-cost-report-charts: NFR8.42, u14-polish-fixes: NFR8.51 | — |
| NFR9 | 예 | u13-cost-report-charts: NFR9.41, u13-cost-report-charts: NFR9.42, u14-polish-fixes: NFR9.51, u14-polish-fixes: NFR9.52 | — |
| NFR10 | 예 | u11-intent-detail: NFR10.3, u11-intent-detail: NFR10.11, u12-dashboard-hero: NFR10.3, u12-dashboard-hero: NFR10.21, u13-cost-report-charts: NFR10.41, u13-cost-report-charts: NFR10.42, u13-cost-report-charts: NFR10.43, u14-polish-fixes: NFR10.51, u14-polish-fixes: NFR10.52, u9-traceability: NFR10.31, u9-traceability: NFR10.3 | — |
| NFR11 | 예 | u10-visual-kit: NFR11.1, u11-intent-detail: NFR11.11, u12-dashboard-hero: NFR11.21, u13-cost-report-charts: NFR11.41, u13-cost-report-charts: NFR11.42, u14-polish-fixes: NFR11.51, u14-polish-fixes: NFR11.52, u9-traceability: NFR11.31 | — |
| AC1.1.1 | 예 | — | u9-traceability: src/server/u9-traceability/chain/gauges.ts |
| AC1.1.2 | 예 | — | u9-traceability: src/server/u9-traceability/chain/gauges.ts |
| AC1.1.3 | 예 | — | u9-traceability: src/web/u9-traceability/TraceTab.tsx |
| AC1.1.4 | 예 | — | u9-traceability: src/server/u9-traceability/chain/gauges.ts |
| AC1.1.5 | 예 | — | u9-traceability: src/server/u9-traceability/chain/gauges.ts |
| AC1.1.6 | 예 | — | u9-traceability: src/server/record-reader/trace.ts |
| AC1.2.1 | 예 | — | u9-traceability: src/web/u9-traceability/TraceTree.tsx |
| AC1.2.2 | 예 | — | u9-traceability: src/server/u9-traceability/chain/links.ts |
| AC1.2.3 | 예 | — | u9-traceability: src/server/u9-traceability/routes.ts |
| AC1.2.4 | 예 | — | u9-traceability: src/web/u9-traceability/tree-model.ts |
| AC1.2.5 | 예 | — | u9-traceability: src/web/u9-traceability/TraceTree.tsx |
| AC1.2.6 | 예 | — | u9-traceability: src/server/u9-traceability/chain/links.ts |
| AC1.2.7 | 예 | — | u9-traceability: src/server/u9-traceability/chain/links.ts |
| AC1.2.8 | 예 | — | u9-traceability: src/server/u9-traceability/chain/links.ts |
| AC1.2.9 | 예 | — | u9-traceability: src/server/u9-traceability/chain/nfr.ts |
| AC1.3.1 | 예 | — | u9-traceability: src/server/u9-traceability/chain/stage-state.ts |
| AC1.3.2 | 예 | — | u9-traceability: src/server/u9-traceability/chain/stage-state.ts |
| AC1.3.3 | 예 | — | u9-traceability: src/server/u9-traceability/chain/stage-state.ts |
| AC1.3.4 | 예 | — | u9-traceability: src/server/u9-traceability/chain/index.ts |
| AC1.3.5 | 예 | — | u9-traceability: src/server/u9-traceability/chain/links.ts |
| AC1.3.6 | 예 | — | u9-traceability: src/web/u9-traceability/status-meaning.ts |
| AC1.3.7 | 예 | — | u9-traceability: src/server/u9-traceability/chain/stage-state.ts |
| AC1.3.8 | 예 | — | u9-traceability: src/server/record-reader/trace.ts |
| AC1.4.1 | 예 | — | u9-traceability: src/web/u9-traceability/TraceListPage.tsx |
| AC1.4.2 | 예 | — | u9-traceability: src/web/u9-traceability/TraceListPage.tsx |
| AC1.4.3 | 예 | — | u9-traceability: src/server/u9-traceability/index.ts |
| AC1.5.1 | 예 | — | u9-traceability: demo/workspaces/orders/aidlc/spaces/default/intents/260902-order-history-export/construction/build-and-test/build-and-test-summary.md |
| AC1.5.2 | 예 | — | u9-traceability: tests/u9-traceability/server/demo-trace-data.test.ts |
| AC1.5.3 | 예 | — | u9-traceability: aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md |
| AC2.1.1 | 예 | — | u12-dashboard-hero: src/web/u8-reports-analytics/HeroSlot.tsx |
| AC2.1.2 | 예 | — | u12-dashboard-hero: src/server/u8-reports-analytics/value-metrics/metrics.ts |
| AC2.1.3 | 예 | — | u12-dashboard-hero: src/server/u8-reports-analytics/value-metrics/metrics.ts |
| AC2.1.4 | 예 | — | u12-dashboard-hero: src/server/u8-reports-analytics/value-metrics/metrics.ts |
| AC2.1.5 | 예 | — | u12-dashboard-hero: src/web/u8-reports-analytics/hero-format.ts |
| AC2.1.6 | 예 | — | u12-dashboard-hero: src/server/u5-cost/ledger/weekly.ts |
| AC2.1.7 | 예 | — | u12-dashboard-hero: src/server/u8-reports-analytics/value-metrics/weeks.ts |
| AC2.1.8 | 예 | — | u12-dashboard-hero: src/web/u8-reports-analytics/hero-format.ts |
| AC2.1.9 | 예 | — | u12-dashboard-hero: src/server/u8-reports-analytics/value-metrics/metrics.ts |
| AC2.2.1 | 예 | — | u12-dashboard-hero: src/web/u3-hierarchy-people/onboarding.ts |
| AC2.2.3 | 예 | — | u12-dashboard-hero: src/web/u3-hierarchy-people/onboarding.ts |
| AC2.2.2 | 예 | — | u12-dashboard-hero: src/web/u3-hierarchy-people/OnboardingCard.tsx |
| AC2.3.1 | 예 | — | u12-dashboard-hero: src/web/u3-hierarchy-people/Dashboard.tsx |
| AC3.1.1 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/timeline/gantt-rows.ts |
| AC3.1.2 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/timeline/GanttTimeline.tsx |
| AC3.1.3 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/timeline/gantt-rows.ts |
| AC3.1.4 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/timeline/GanttTimeline.tsx |
| AC3.2.1 | 예 | — | u10-visual-kit: src/web/app-shell/visual/colors.ts, u11-intent-detail: src/web/u4-decisions-time/timeline/GanttTimeline.tsx |
| AC3.2.2 | 예 | — | u10-visual-kit: src/web/app-shell/visual/semantic-colors.css |
| AC4.1.1 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/graph/viewport.ts |
| AC4.1.2 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/graph/GraphToolbar.tsx |
| AC4.2.1 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/graph/layout.ts |
| AC4.2.2 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/graph/cluster.ts |
| AC4.2.3 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/graph/cluster.ts |
| AC4.2.4 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/graph/GraphParts.tsx |
| AC4.2.5 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/graph/DecisionGraph.tsx |
| AC5.1.1 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/detail-query.ts |
| AC5.1.2 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/SummaryTab.tsx, u9-traceability: src/web/u9-traceability/TraceSummaryLine.tsx |
| AC5.1.3 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/IntentDetailPage.tsx |
| AC5.2.1 | 예 | — | u11-intent-detail: src/web/u4-decisions-time/feed/DecisionFeed.tsx |
| AC5.3.1 | 예 | — | u11-intent-detail: src/web/u7-demo/scenes.ts |
| AC6.1.1 | 예 | — | u13-cost-report-charts: src/web/u5-cost/charts/CostShareDonut.tsx |
| AC6.1.2 | 예 | — | u13-cost-report-charts: src/web/u5-cost/charts/cost-chart-state.ts |
| AC6.2.1 | 예 | — | u13-cost-report-charts: src/server/u5-cost/ledger/daily.ts |
| AC6.3.1 | 예 | — | u13-cost-report-charts: src/web/u8-reports-analytics/TrendLine.tsx |
| AC6.3.2 | 예 | — | u13-cost-report-charts: src/server/u8-reports-analytics/value-metrics/trend.ts |
| AC6.3.3 | 예 | — | u13-cost-report-charts: src/web/u8-reports-analytics/trend-format.ts |
| AC6.4.1 | 예 | — | u13-cost-report-charts: src/web/u8-reports-analytics/heatmap/ActivityHeatmap.tsx |
| AC6.4.2 | 예 | — | u13-cost-report-charts: src/server/u8-reports-analytics/value-metrics/activity.ts |
| AC6.4.3 | 예 | — | u13-cost-report-charts: src/web/u8-reports-analytics/heatmap/ActivityHeatmap.tsx |
| AC7.1.1 | 예 | — | u14-polish-fixes: src/web/app-shell/visual/MetricCard.tsx |
| AC7.1.2 | 예 | — | u14-polish-fixes: src/web/app-shell/visual/Skeleton.tsx |
| AC7.2.1 | 예 | — | u14-polish-fixes: src/web/u5-cost/share-colors.ts |
| AC7.4.1 | 예 | — | u14-polish-fixes: src/web/app-shell/visual/Avatar.tsx |
| AC7.3.1 | 예 | — | u14-polish-fixes: src/web/u2-ingestion/TopBar.tsx |
| AC7.3.2 | 예 | — | u14-polish-fixes: src/web/app-shell/document-title.tsx |
| AC7.3.3 | 예 | — | u14-polish-fixes: src/web/app-shell/ShellLayout.tsx |
| AC7.3.4 | 예 | — | u14-polish-fixes: src/web/app-shell/title.ts |
| AC8.1.1 | 예 | — | u14-polish-fixes: src/web/u3-hierarchy-people/IntentTable.tsx |
| AC8.1.2 | 예 | — | u14-polish-fixes: src/web/u3-hierarchy-people/IntentListPage.tsx |
| AC8.2.1 | 예 | — | u14-polish-fixes: src/server/u3-hierarchy-people/directory/progress.ts |
| AC8.2.2 | 예 | — | u14-polish-fixes: src/web/app-shell/visual/RelativeTime.tsx |
| AC8.3.1 | 예 | — | u14-polish-fixes: src/web/u4-decisions-time/DecisionKind.tsx |
| AC8.4.1 | 예 | — | u14-polish-fixes: src/web/index.html |

## Assumptions & Open Questions

None.
