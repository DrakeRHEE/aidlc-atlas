# 통합 시험 안내 — AIDLC Atlas 가치 시각화 (Standard)

> 입력: U9~U14 `code-generation/unit-test-instructions.md`, U9~U14 `infrastructure-design/cicd-pipeline.md`, `inception/contract-design/contract-summary.md`(C15~C29), `vitest.config.ts`, `playwright.config.ts`, 지난 인텐트 `integration-test-instructions.md`.

## 도구와 설정

- **Vitest** 프로젝트: `server`(Node — 서버, DOM 없는 화면 순수 함수), `web`(jsdom, 화면), `memory`(`--expose-gc`), `git`(가짜 Git HTTP 서버). 시험 환경은 `ATLAS_DEMO_SELF=off`.
- **Fastify `inject`**: 서버 시험은 실제 라우트를 포트 없이 부른다(C15~C23, C29 응답 모양, 400·404·409, `no-store`).
- **Playwright + axe**(Chromium): `npm run build` 뒤 실제 빌드 서버(CSP 적용)를 띄워 화면을 끝까지 누른다. axe는 모든 등급, 라이트·다크.

## 단위 사이 경계와 그것을 확인하는 시험

| 경계 | 계약 | 시험 |
|---|---|---|
| 추적 기록 읽기(RecordReader → TraceIndex, U9) | C18 | U9 `read-trace.test.ts`·`parse-trace.test.ts`·`parse-matrix.test.ts`, `trace-index.test.ts`(스냅샷 바뀜·재시도·LRU) |
| 추적 경로(U9 서버 → U9 화면, U11 탭 자리) | C15~C17, C26 | U9 `routes.test.ts`, `trace-tab.test.tsx`, 끝-끝 `trace.spec.ts`, U11 `detail-tabs.spec.ts`(`?tab=trace`) |
| ValueMetrics가 쓰는 U4·U5 문(U12·U13) | C20, C28 | U12 `metrics.test.ts`·`u4-scope.test.ts`·`u5-weekly.test.ts`, U13 `trend.test.ts`·`activity.test.ts`·`snapshot-retry.test.ts`, U13 `charts-scale.test.ts`(진짜 U3·U4·U5) |
| 계산 입력 공유(U8 `calc/inputs.ts` → ReportsAnalytics·ValueMetrics) | C20 | U13 `inputs.test.ts`, 지난 U8 시험 전부 |
| 핵심 지표·차트 경로(U8·U5 서버 → 화면) | C19, C21~C23 | U12 `routes.test.ts`, U13 `routes.test.ts`, 끝-끝 `dashboard-hero.spec.ts`·`charts.spec.ts` |
| 인텐트 진행률(U3 서버 → U3·U1 화면) | C29 | U14 `progress-route.test.ts`·`stage-progress.test.ts`·`intent-list.test.tsx`·`detail-header.test.tsx` |
| 공통 시각 부품(U10 → U9·U11·U12·U13·U14) | C25 | U10 부품·대비 시험, U14 `parts.test.tsx`, 끝-끝 axe |
| 숫자 자리·인텐트 상세 주소(U3·U11 → U7·U9·U12·U14) | C26, C27 | U11 `detail-tabs.test.tsx`, U12 `onboarding-card.test.tsx`, U14 `intent-list.test.tsx`, 시연 끝-끝 `demo.spec.ts` |
| 앱 틀(위 표시줄 칸 순서·문서 제목·공유 틱) | C13 | U14 `app-shell.test.tsx`·`settings-menu.test.tsx`·`title.test.ts`, 끝-끝 `polish.spec.ts` |
| 보안 헤더·CSP | NFR2 | 끝-끝 CSP 위반 감시(`tests/e2e/helpers/csp.ts`)를 U9·U11·U12·U13·U14 끝-끝이 씀 |

## 실행

```bash
npm test                 # 모든 Vitest 프로젝트 + 커버리지(전체 80%, 경로 기준 스물)
npm run test:e2e         # 모든 단위의 끝-끝(Chromium)
npx vitest run tests/<unit>            # 한 단위만
npx vitest run tests/<unit> --coverage # 한 단위 + 그 단위가 가진 경로 기준만
```

단위 하나만 커버리지로 돌리면 `vitest.config.ts`가 그 단위의 경로 기준만 건다. 전체 80% 기준은 늘 걸리므로 단위 실행은 그 기준만으로 종료 1이 될 수 있다 — 그것은 실패한 시험이 아니다.

## 기대 커버리지

- 전체 줄 80% 이상(team.md). 경로 95%(스물): `src/shared/time-rules/**`, `src/server/u5-cost/ledger/**`, `src/server/u6-governance/rules/**`, `src/server/u8-reports-analytics/calc/**`, `src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts`, `src/web/u4-decisions-time/graph/{cluster,viewport}.ts`, `src/web/u4-decisions-time/timeline/gantt-rows.ts`, `src/server/u8-reports-analytics/value-metrics/**`, `src/web/u8-reports-analytics/{hero-format,trend-format}.ts`, `src/web/u3-hierarchy-people/{onboarding,list-model}.ts`, `src/server/record-reader/trace.ts`, `src/server/u9-traceability/chain/**`, `src/web/u9-traceability/tree-model.ts`, `src/web/u5-cost/charts/donut-slices.ts`, `src/web/u8-reports-analytics/heatmap/heat-model.ts`, `src/server/u3-hierarchy-people/directory/progress.ts`, `src/web/app-shell/title.ts`. 값은 낮추지 않는다.

## 시험 데이터

- 샘플 워크스페이스 `demo/workspaces/**`(U9가 세 인텐트에 지어낸 추적 기록을 더함). 설계 한계 규모는 시험 안에서 만드는 합성 스냅샷·임시 폴더(U9 `trace-world.ts`, U13 `charts-world.ts`, U14 진행률 규모). 실제 사내 데이터는 쓰지 않는다(project.md 금지 규칙).

## Assumptions & Open Questions

None.
