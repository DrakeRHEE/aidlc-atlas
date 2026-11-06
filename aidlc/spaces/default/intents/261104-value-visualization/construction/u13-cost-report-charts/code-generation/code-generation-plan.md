# 코드 생성 계획 — U13 비용·보고 차트

## Summary

- Builds: 비용 화면의 모델·에이전트 비중 도넛 둘과 날짜별 비용 선(표로 보기·빈 상태 셋), 보고 요약의 직전 기간 증감 줄 여섯과 8주 추이 스파크라인, 요일×시 활동 히트맵(사람 활동만 토글·키보드), 그 뒤의 서버 경로 셋(`/cost/daily`·`/reports/trend`·`/reports/activity`)과 지연 묶음 둘(`cost-charts`·`report-charts`), 그리고 U11 끝-끝 시간 초과 고침(별도 커밋)
- Touches: `src/server/u5-cost/{index.ts, routes.ts, ledger/{daily.ts, scope.ts, summary.ts, weekly.ts}}`, `src/server/u8-reports-analytics/{index.ts, register.ts, routes.ts, calc/inputs.ts, value-metrics/{index.ts, trend.ts, activity.ts}}`, `src/shared/contracts/`, `src/web/u5-cost/{CostPage.tsx, api.ts, messages.ts, charts/}`, `src/web/u8-reports-analytics/{SummaryTab.tsx, ReportCharts.tsx, TrendLine.tsx, trend-format.ts, heatmap/, api.ts, messages.ts}`, `vite.config.ts`, `vitest.config.ts`, `scripts/check-bundle.mjs`, `tests/u13-cost-report-charts/`·`tests/e2e/u13-cost-report-charts/`(새), `tests/e2e/u11-intent-detail/detail-tabs.spec.ts`, 기존 시험 대역 도우미·기대값
- Tests: 새 시험 파일 약 18개 120여 개(날짜별 비용·계산 입력·증감·활동·캐시·경로·경계 린트·화면 순수 함수·화면, 경로 기준 셋 95%), 규모 시험(인텐트 2,000개), 끝-끝 1개 파일(차트 시간·키보드·axe 라이트·다크·CSP), 묶음 검사 셋, 기존 시험은 값만 고침(확인 수 유지)

> 입력: `construction/u13-cost-report-charts/functional-design/{entities.md, rules.md BR95.1~BR98.1, functional-spec.md, frontend-components.md 6·7절}`, `nfr-requirements/`(NFR1.41~NFR11.42), `nfr-design/{performance-design.md 1~7절, security-design.md, reliability-design.md, observability-design.md, scalability-design.md, logical-components.md 1~4절}`, `infrastructure-design/{infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md}`, `inception/contract-design/contract-summary.md`(C20~C23, C25, C28), `inception/units-generation/unit-of-work.md`(U13), `inception/requirements-analysis/requirements.md`(FR6), `inception/refined-mockups/`(mockups.md 4·5절, interaction-spec.md ActivityHeatmap, design-system-mapping.md), `construction/u10-visual-kit/`(Sparkline·공통 색), `construction/u12-dashboard-hero/`(value-metrics·weekly), `construction/u9-traceability/code-generation/code-summary.md`(진입 묶음 700,015B, 여유 9,595B).
>
> 이 단위가 구현하는 스토리: US6.1, US6.2, US6.3, US6.4.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(이전 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤 테스트가 부담이 가장 적다. 이 방식으로 U1~U8을 시험과 함께 끝냈다(시험 파일 142개, 끝-끝 명세 8개). 이번에도 이 방식을 바꾸자는 요청은 없었다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 설계에서 정한 경로별 기준(지금 `vitest.config.ts`의 95% 다섯 곳)도 지킨다. 이 기준들은 단계를 통과시키려고 낮추지 않는다.\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. (Q3)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. (Q5)\n- 검사는 두 겹이다: (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`(린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사)를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 `verify`를 Node 22·24로 다시 돌리고 `npm audit`(high 이상)도 따로 돌린다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, Q10)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:6186a2cee04e2f88a7df7904a4d079852a16cf1213e41309da9c99b6a80e15cf",
  "contract_sha256": "sha256:f01ba719ee90a5b75bdec549e735ee94d30be99789caa5c5165cdb97eec524b3"
}
```

층 대응: "Data model"은 공유 응답 타입(C21~C23, C28 더함), "Repository / data access"는 U5 날짜별 비용 계산(`ledger/`)과 U8 계산 입력 옮김(`calc/inputs.ts`), "Business logic"은 증감·주간 추이·활동 수 계산(`value-metrics/`), "API"는 ValueMetrics 문·캐시와 경로 셋, "Frontend"는 비용 차트(도넛·선)·증감 줄·히트맵과 지연 묶음이다.

## 단계

### 틀과 설정

- [x] **Step 1. U11 끝-끝 시간 초과 고치기(별도 커밋, cicd-pipeline 2절).** `tests/e2e/u11-intent-detail/detail-tabs.spec.ts:229`(axe 라이트·다크 시험)의 지금 소요 시간을 로컬에서 재서 기록한다. 라이트·다크 두 번 도는 시험이면 테마별 시험 둘로 나누는 쪽을 먼저 보고, 아니면 `test.setTimeout`을 잰 값의 두 배로 늘린다. 확인 내용(axe 상태 목록·CSP 0건)은 그대로. 이 변경만 `npm run verify` 뒤 따로 커밋한다(커밋 메시지에 이유와 잰 값).
- [x] **Step 2. 시작 측정.** `npm run build` 뒤 U13 전 진입 묶음 gzip 바이트를 기록한다(설계 기준 700,015B). `npm run typecheck`가 지금 통과함을 확인해 둔다(Step 10에서 `main.ts` 무수정 상태로 다시 확인).
- [x] **Step 3. 시험 설정 먼저(NFR9.41·9.42).** `vitest.config.ts`: server include `tests/u13-cost-report-charts/server/**/*.test.ts`·`tests/u13-cost-report-charts/web/**/*.test.ts`, web include `tests/u13-cost-report-charts/web/**/*.test.tsx`. `PATH_TARGETS`: `src/server/u8-reports-analytics/value-metrics/**` 소유자에 `u13-cost-report-charts`를 더하고, 새 세 줄 95%·소유자 [u13-cost-report-charts] — `src/web/u5-cost/charts/donut-slices.ts`, `src/web/u8-reports-analytics/trend-format.ts`, `src/web/u8-reports-analytics/heatmap/heat-model.ts`. `tests/u10-visual-kit/server/vitest-config.test.ts`: 전체 기준 수 14 → 17(이유: U13 세 줄), u13 범위 기준(지난 `ledger/**`·`calc/**`·`value-metrics/**` + 새 셋)과 include를 확인하는 줄을 더함.
- [x] **Step 4. 시험 실행기 확인.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts`가 통과하고 `npx vitest run tests/u13-cost-report-charts`가 (아직 파일이 없어) "No test files found"로 끝나는지 확인. 명령은 `unit-test-instructions.md`대로.
- [x] **Step 5. ESLint(security-design 4절).** 새 파일이 지난 블록을 그대로 받는지 확인한다: `calc/inputs.ts`는 U8 `calc/**` 시계 금지·U8 서버 블록, `src/server/u5-cost/ledger/{daily.ts, scope.ts}`는 `ledger/**` 블록, `src/web/u5-cost/charts/**`·`src/web/u8-reports-analytics/{heatmap/**, TrendLine.tsx, trend-format.ts}`는 지난 웹 단위 경계. 빠진 곳이 있을 때만 `eslint.config.js`에 경로를 더한다.

### 데이터 모양 (Data model)

- [x] **Step 6. 구현.** `src/shared/contracts/`: C21 `CostDaily`(level, key, from, to, clipped, hasCostEver, points: `DailyCostPoint { date, usd, unknownCount }`), C22 `ReportTrend`(period, previousPeriod | null, previousHasData, costHasUnpriced, deltas: `PeriodDelta { metric, current, previous, change, isNew }` 여섯, weekly: `TrendWeek { start, end, partial, values }` 여덟), C23 `ActivityHeatmap`(period, humanOnly, cells 7×24, max, total), metric enum, 각 `*_REQUIRED_FIELDS`, contracts `index.ts`에서 내보냄. C28 ValueMetrics scope()에 `auditTimes`만 더함(hero 필드·뜻 그대로).
- [x] **Step 7. 시험.** `tests/u13-cost-report-charts/server/contracts.test.ts` 5개(REQUIRED_FIELDS 셋, metric enum 여섯, 7×24 모양 상수, C28 hero 필드 그대로).

### 날짜별 비용과 계산 입력 (Repository / data access)

- [x] **Step 8. 구현.** U5: `ledger/summary.ts`에서 `inScope`·`scopeExists` 내보냄, 새 `ledger/scope.ts` `forEachStageCostInScope(view, scope, fn)`(콜백, 배열 없음), 새 `ledger/daily.ts` `dailyCents(view, scope, from, to, today)`(BR95.1 — 열린 끝 정하기, 366일 넘으면 derived는 clipped·둘 다 주면 입력 오류, 조밀한 날짜 Map, 금액 모름은 unknownCount, hasCostEver). `ledger/weekly.ts`는 `forEachStageCostInScope(view, null, fn)`로 바꾸되 `hasCostEver`·한 구간 `earliest` 사전 걸러내기 그대로. `index.ts` `CostLedger.daily(level, key, from?, to?)`(today = `dateInZone(now(), timeZone)`을 여기서, 모르는 범위 null). U8: 새 `calc/inputs.ts` — 지난 `intentsOf`·`auditTimesOf` 몸통 그대로 옮겨 내보냄, 구조 타입 `TimelineSource`, `class AuditTimeSlot`(WeakMap<Snapshot, Map<string, Float64Array>>). `index.ts`는 이것을 가져다 쓰고 지난 `this.audit` 필드를 주입받은 AuditTimeSlot으로 바꿈.
- [x] **Step 9. 시험.** `tests/u13-cost-report-charts/server/daily.test.ts` 8개(AC6.2.1 점 합 = 같은 범위·기간 summary 합계, 조밀(비용 없는 날 "0.00"), period=all·from만·to만, 366일 넘으면 clipped·to에서 거꾸로 366일, 둘 다 주고 366일 넘으면 입력 오류, 금액 모름 unknownCount·0으로 더하지 않음, 비용 없음 → 빈 points·hasCostEver false, 서버 시간대 날짜 경계). `scope-helper.test.ts` 3개(org·project·intent 범위 콜백 수 = inScope 수, 범위 없음 = 전체, weekly 결과 그대로 — 지난 U12 weekly 시험도 그대로 통과). `inputs.test.ts` 4개(옮긴 intentsOf·auditTimesOf가 지난 값과 같음, 오름차순 Float64Array, AuditTimeSlot 같은 스냅샷 재사용, 같은 snapshotId·다른 내용 두 스냅샷이 섞이지 않음). 지난 U8 시험 전부 그대로 통과.

### 증감·추이·활동 계산 (Business logic)

- [x] **Step 10. 구현.** `src/server/u8-reports-analytics/value-metrics/trend.ts`(BR96.1·BR96.2 — 직전 기간 = 같은 날 수, 한 스냅샷 읽기 안에서 U5 summary 지금·직전·8주 열 번 + `listProjects` 한 번, 비교 뒤 await 없이 `summarizePeriod` 열 번, 센트 비교 change·isNew, previousHasData(auditTimes 최솟값과 직전 끝 비교), 직전 시작이 REPORT_MIN_DATE 앞 → previous null, costHasUnpriced, 8주 weekStartsOf·partial 그대로), `activity.ts`(BR97.1 — humanOnly false: AuditTimeSlot 배열을 이진 탐색으로 자르고 시각마다 `wallClockCell`, true: scopeEvents의 isHumanDecision occurredAt, total = 칸 합). `index.ts`: `ValueMetricsOptions` 넓힘(`decisions: DecisionsDoor & HeroDecisionsDoor`, `cost: CostDoor & HeroCostDoor`, `directory`, `reportPeriod`, `auditSlot`), `trend(period)`·`activity(period, humanOnly)`, 재시도 5번 → `ReportRetryError`, 캐시 각 최근 8개(풀린 period.to가 오늘 앞일 때만, 키 `trend|snapshotId|from|to`·`activity|snapshotId|from|to|humanOnly`, 스냅샷 바뀌면 비움), `clearCache()`, scope().auditTimes. `register.ts` `createU8`: AuditTimeSlot 하나를 만들어 ReportsAnalytics·ValueMetrics에 주입, ValueMetrics에 directory·reportPeriod. 그 뒤 `npm run typecheck`로 `main.ts` 무수정 통과 확인. 첫 규모 측정에서 trend 캐시 없음이 1.2초 이상이면 8주 값을 `summarizeWeeks`(한 번 훑어 주 칸에 나눔)로 바꾼다(한도는 그대로).
- [x] **Step 11. 시험.** `tests/u13-cost-report-charts/server/trend.test.ts` 8개(AC6.3.3 12·10 → 0.2, 같음·둘 다 0 → 변화 없음 값, AC6.3.2 직전 0 → isNew, current = 같은 기간 /reports/summary totals, 직전 자료 없음, REPORT_MIN_DATE 앞 → previous null·previousHasData false, 비용 센트 비교·costHasUnpriced, 8주·partial 두 경우·주 값 = 그 주 summary). `activity.test.ts` 8개(AC6.4.1 칸 수, humanOnly total ≤ 전체, AC6.4.2 `America/New_York` 3월(없는 시각)·11월(두 번 오는 시각 같은 칸), `Asia/Kolkata`·`Asia/Kathmandu` 30·45분, 기간 경계 [start, end) 이진 탐색, total = 칸 합, 빈 기간 0). `trend-cache.test.ts` 5개(to = 어제 → 두 번째 요청 캐시, to = 오늘 → 매번 계산, now를 앞으로 옮기면 to = 오늘 current = summary totals(열린 실행 경과 늘어남), 기본 기간은 풀린 from·to로 키, 스냅샷 바뀌면 비움·최근 8개). `snapshot-retry.test.ts` 3개(trend·activity 스냅샷 바뀜 → 다시, 5번 → 409, 옛 결과 캐시 안 넣음). 지난 U12 hero 시험 전부 그대로.

### 경로 (API)

- [x] **Step 12. 구현.** U5 `routes.ts`: `GET /api/v1/cost/daily`(지난 summary 스키마에서 page 뺌, 모르는 쿼리 이름은 지난 `removeAdditional`대로 버림, 둘 다 주고 366일 넘으면 400 field `to`, 모르는 key 404, `cache-control: no-store`). U8 `routes.ts`: `run()`의 kind에 `'trend' | 'activity'`, 허용 쿼리 이름 `names` 인자(기본 `QUERY_NAMES`), `GET /api/v1/reports/trend`(periodQuery), `GET /api/v1/reports/activity`(periodQuery + `humanOnly` enum `'true'|'false'`), 둘 다 no-store, 400 details.fields 이름만, 409 report-retry-exhausted, 로그 줄 kind trend·activity(수와 시간만).
- [x] **Step 13. 시험.** `tests/u13-cost-report-charts/server/routes.test.ts` 8개(C21 모양·no-store·열린 끝·clipped, daily 366일 400·모르는 key 404·모르는 쿼리 버림, C22 모양·no-store, C23 모양, humanOnly=true 200·humanOnly=x 400, 다른 시간대 400, 409, 로그 줄에 값 없음). `lint-boundaries.test.ts` 3개((가) `calc/inputs.ts`에서 `Date.now()` 오류, (나) U5 `charts/`에서 U8 화면 가져오기 오류, (다) U8 `heatmap/`에서 U5 화면 가져오기 오류). `tests/u13-cost-report-charts/fixtures/charts-world.ts`(`synthWorld({ plainPerIntent: 28, costPerIntent: 15 })`, 지어낸 값, 저장소에 파일 안 씀) + `charts-scale.test.ts` 5개(`u8App` 진짜 U3·U4·U5, beforeAll 180초·시험마다 60초, 예열 1 + 5회 중앙값: trend(to 어제) 캐시 없음 ≤ 1,500ms·있음 ≤ 100ms, trend(to 오늘) ≤ 1,500ms, activity 캐시 없음 ≤ 500ms·있음 ≤ 50ms, daily 366일 ≤ 200ms, `CI === 'true'` 두 배; 인텐트당 실행 수 기록).

### 화면 (Frontend)

- [x] **Step 14. 구현.** U5 화면: `charts/donut-slices.ts`(BR95.2 — 아는 금액 줄만, 1~9 모델·에이전트 색, 10번째부터 "기타" 센트 합·비중 = 센트 합 ÷ 아는 합, 차이 줄 값), `charts/cost-chart-state.ts`(BR95.4 `no-record | unpriced-only | zero | ok`), `charts/CostShareDonut.tsx`(PieChart donut, 가운데 합계 "합계(추정)", ariaLabel·ariaDescription·i18nStrings ko·en, 차이 한 줄), `charts/DailyCostLine.tsx`(BR95.3 LineChart, 툴팁 금액 모름 수, [표로 보기], clipped 글자), `charts/CostCharts.tsx`(daily 요청·상태·다시 시도), `CostPage.tsx`(`React.lazy(() => import('./charts/CostCharts.tsx'))` + 오류 경계 + aria-live 불러오는 중, 지난 표·testid 그대로), `api.ts` fetchCostDaily, `messages.ts`(ko·en). U8 화면: `trend-format.ts`(BR96.3 `deltaText`·`deltaPrefix`·단위·"새로 생김"·"변화 없음"·"직전 자료 없음"·"(일부 금액 모름)"·"—"), `TrendLine.tsx`(증감 한 줄 + U10 Sparkline 8주, aria-label 여덟 값·주 이름, partial 속 빈 점), `heatmap/heat-model.ts`(`heatIntensity` 0~0.4, `heatCellLabel`, `nextHeatCell` ←→↑↓ Home End), `heatmap/ActivityHeatmap.tsx`(BR97.2 role grid 7×24 HTML 칸, roving tabindex·포커스 기억, Toggle 사람 활동만 + 설명 줄, aria-live, [표로 보기], 빈 상태), `ReportCharts.tsx`(trend 요청 + TrendLine 여섯 + 히트맵), `SummaryTab.tsx`(lazy 껍데기 + 오류 경계, 지난 요약 표 그대로), `api.ts` fetchReportTrend·fetchReportActivity, `messages.ts`(ko·en). `vite.config.ts` `codeSplitting.groups`에 `cost-charts`·`report-charts`(priority -2, `includeDependenciesRecursively: false`, performance-design 6절의 경로 test). 진입 증가가 3KB를 넘으면 새 문구를 지연 묶음 쪽 문구 등록으로 옮긴다.
- [x] **Step 15. 시험.** `tests/u13-cost-report-charts/web/donut-slices.test.ts` 6개(9색 + 기타, 기타 센트 비중, 모르는 금액 제외 수, 반올림 차이 줄, 줄 9개 이하면 기타 없음, 빈 줄). `cost-chart-state.test.ts` 4개(no-record, unpriced-only 두 경로, zero, ok). `trend-format.test.ts` 8개(AC6.3.3 "▲ 2 (+20%)", ▼, 시간 소수 첫째·비용 $0.01, 새로 생김, 변화 없음, 직전 자료 없음, "—", 일부 금액 모름, 전주 대비·직전 n일 대비). `heat-model.test.ts` 6개(진하기 0~0.4·max 0, 칸 이름 ko·en "0건", ←→↑↓ 끝에서 멈춤, Home·End). `cost-charts.test.tsx` 8개(AC6.1.1 도넛 둘·가운데 합계·지난 표 그대로, AC6.1.2 기록 없음·진짜 0 문구, 금액 모름뿐 문구, AC6.2.1 선 점 수·표로 보기, clipped 글자, 요청 실패 그 자리만·다시 시도, 지연 import 실패 → 그 자리만, 기간 바꾸면 다시 부름). `report-charts.test.tsx` 8개(AC6.3.1 증감 여섯·스파크라인 aria-label, AC6.4.1 칸 168·글자·토글 → humanOnly=true 요청, 포커스 토글에 남음, 키보드 이동·Tab 정지 하나·다시 들어오면 기억한 칸, aria-live 문구 셋, AC6.4.3 빈 상태, 표로 보기, trend 실패 → 그 줄만 "—"). `contrast.test.ts` 2개(히트맵 진하기 40%에서 글자 대비 4.5:1, 라이트·다크). 테스트 대역 도우미(`tests/u5-cost/web/helpers.ts`·`tests/u8-reports-analytics/web/helpers.ts`)에 새 경로 응답을 더한다(기대값 아님). 기존 시험 기대값이 바뀌면 값만 고치고 이유를 기록 — 계획 때 grep으로 본 범위: U5 `cost-page.test.tsx`·U8 `reports.test.tsx`는 요청 수를 세는 단언이 없고, `vitest-config.test.ts`의 14 → 17만 확정.

### 끝-끝과 묶음

- [x] **Step 16. 묶음 검사.** `scripts/check-bundle.mjs`: 빌드 manifest에서 `cost-charts`·`report-charts` 조각을 찾아 (가) 이름마다 정확히 하나, (나) 진입(`index.html`)에서 정적 import로 닿지 않음(dynamicImports로만), (다) 그 조각 + 정적으로 끌고 오는 진입 밖 조각의 JS·CSS gzip 합 ≤ `COST_CHARTS_LIMIT_BYTES` 150KB, `REPORT_CHARTS_LIMIT_BYTES`(첫 측정 × 1.5, 상한 50KB). 지난 한도 그대로. check-bundle 시험에 세 검사 각각 통과·실패 벡터. `cost-charts`가 150KB를 넘으면 `cost-donut`·`cost-line` 둘로 나눈다.
- [x] **Step 17. 끝-끝.** `tests/e2e/u13-cost-report-charts/charts.spec.ts`: 샘플 모드 비용 화면 열고 도넛·선까지 1초, 기간 바꿈 뒤 1초, 보고 화면 증감·히트맵 1초(NFR1.44), 응답 도착(`waitForResponse`)부터 히트맵 168칸·선 점 다 생길 때까지 100ms 3회 중앙값(NFR1.45 — 넘으면 이유를 기록), 히트맵 키보드만으로 이동·토글, axe 모든 등급 라이트·다크(비용: 도넛·선·표로 보기·빈 상태 셋 — 시험 데이터로, 보고: 증감·히트맵·토글·빈 상태·불러오는 중), `watchCsp` 0건, `CI === 'true'` 두 배. 시연 장면 5(`u5-share-model`) 등 지난 끝-끝 그대로.
- [x] **Step 18. 단위 범위 실행.** `unit-test-instructions.md`의 명령으로 U13 시험 전부 통과, 새 경로 기준 셋·`value-metrics/**` 줄 커버리지 기록, 규모 측정값 기록. 한도를 넘으면 멈추고 측정값과 함께 보고(한도를 늘리지 않음).
- [x] **Step 19. 전체 확인.** `npx prettier --write`(바꾼 파일), `npm run verify` 통과(경로 기준 열일곱, 진입 묶음 한도, 차트 조각 검사, axe 모든 등급). `verify` 전체 소요 시간을 재서 기록(15분 넘으면 알림).
- [x] **Step 20. 기록.** `code-summary.md`(바꾼 파일, 시험 수, 커버리지, 규모·화면 측정값, 진입 묶음 전·후와 U13 증가분, 차트 조각 크기와 한도, U11 시험 잰 값과 고친 방법, verify 소요 시간, 기존 시험 기대값 변경과 이유), `traceability.json`, `source-manifest.json`.

## 스토리 → 단계

| 스토리 | 단계 |
|---|---|
| US6.1 모델·에이전트 비중 도넛 | Step 6, 14~17 |
| US6.2 날짜별 비용 추이 | Step 6, 8, 9, 12~17 |
| US6.3 보고 증감과 주간 추이 | Step 6, 8, 10~15, 17 |
| US6.4 활동 히트맵 | Step 6, 8, 10~15, 17 |

## 지키는 것

- 새 실행 의존 0개(Cloudscape 차트와 그것이 끌고 오는 d3-shape·d3-path는 이미 설치된 의존), CSP·바인딩 그대로, `main.ts`·`ci.yml` 그대로.
- 지난 API 응답 값과 화면 숫자 뜻 그대로(contracts·value-metrics는 더하기만, 지난 표·testid 그대로, 시연 장면 5 그대로).
- 지난 U8·U12 시험 전부 그대로 통과(옮긴 몸통·weekly 공용 도우미).
- 시험 데이터는 지어낸 값만, 샘플 데이터 바꾸지 않음(project.md).
- 기존 시험 기대값 변경은 값만, 확인 수 유지, 이유는 코드 요약에.
- 커밋: U11 시험 고침 하나(Step 1), U13 하나(`npm run verify` 통과 뒤), 각각 `main`에 커밋하고 푸시(team.md).
