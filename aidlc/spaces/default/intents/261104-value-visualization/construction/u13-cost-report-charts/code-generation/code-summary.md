# 코드 요약 — U13 비용·보고 차트

> 입력: `code-generation-plan.md`(Step 1~20, 승인됨), `unit-test-instructions.md`, `construction/u13-cost-report-charts/functional-design/`·`nfr-requirements/`·`nfr-design/`·`infrastructure-design/`, `inception/contract-design/contract-summary.md`(C20~C23, C25, C28). 커밋은 하지 않았다(지휘자가 커밋한다).

## 만든 것·바꾼 것

| 구분 | 파일 |
|---|---|
| U11 끝-끝 고침(Step 1, 따로 커밋) | `tests/e2e/u11-intent-detail/detail-tabs.spec.ts` — 이 파일만 |
| 공유 응답 타입 | `src/shared/contracts/charts.ts`(C21 `CostDaily`·`DailyCostPoint`, C22 `ReportTrend`·`PeriodDelta`·`TrendWeek`·`TREND_METRICS`, C23 `ActivityHeatmap`, `CHART_REQUIRED_FIELDS`, `DAILY_MAX_DAYS`·`HEATMAP_DAYS/HOURS`·`TREND_WEEK_COUNT`), contracts `index.ts` |
| U5 날짜별 비용 | `ledger/scope.ts`(새, `forEachStageCostInScope` 콜백), `ledger/daily.ts`(새, `dailyCents`), `ledger/summary.ts`(`inScope`·`scopeExists` 내보냄), `ledger/weekly.ts`(공용 도우미 사용, 사전 걸러내기 그대로), `index.ts`(`CostLedger.daily`), `routes.ts`(`GET /cost/daily`, no-store) |
| U8 계산 입력 | `calc/inputs.ts`(`intentsOf`·`auditTimesOf`·`organizationsOf` 몸통 그대로 옮김, `TimelineSource`, `AuditTimeSlot`), `index.ts`(가져다 씀, `auditSlot` 주입), `register.ts`(슬롯 하나 만들어 둘에 주입, ValueMetrics에 chart 문) |
| 증감·활동 | `value-metrics/trend.ts`(새), `value-metrics/activity.ts`(새), `value-metrics/index.ts`(`trend`·`activity`·캐시·`clearCache`·`scope().auditTimes`), `routes.ts`(`/reports/trend`·`/reports/activity`, `run()`의 kind·names) |
| 비용 화면 | `src/web/u5-cost/{LazyCostCharts.tsx(새, lazy 껍데기 + 오류 경계), CostPage.tsx, api.ts(fetchCostDaily), messages.ts(껍데기 문구 셋)}`, `charts/{CostCharts.tsx, CostShareDonut.tsx, DailyCostLine.tsx, donut-slices.ts, cost-chart-state.ts, use-chart-request.ts, messages.ts}`(새, 지연 묶음) |
| 보고 화면 | `src/web/u8-reports-analytics/{ReportChartsSlot.tsx(새, lazy 껍데기), SummaryTab.tsx, api.ts}`, `{ReportCharts.tsx, TrendLine.tsx, trend-format.ts, chart-request.ts, chart-messages.ts, heatmap/ActivityHeatmap.tsx, heatmap/heat-model.ts}`(새, 지연 묶음) |
| 설정 | `vitest.config.ts`(include 셋, 경로 기준 셋, value-metrics 소유자 u13), `eslint.config.js`(U13 보고 차트 블록 — U5 화면 금지, trend·activity 시계 금지), `vite.config.ts`(`cost-charts`·`report-charts` 그룹, priority -2), `scripts/check-bundle.mjs`·`.d.mts`(`checkChartChunks`, 한도 상수) |
| 새 시험 | `tests/u13-cost-report-charts/`(server 13, web 9 + i18n 도우미, fixtures 3), `tests/e2e/u13-cost-report-charts/charts.spec.ts` |
| 바꾼 시험·도우미 | `tests/u10-visual-kit/server/vitest-config.test.ts`, `tests/u5-cost/web/helpers.ts`·`tests/u8-reports-analytics/web/helpers.ts`(새 경로 응답 — 기대값 아님) |

새 실행 의존 0개(`package.json` 무변경). CSP·`127.0.0.1` 바인딩·`main.ts`·`ci.yml` 무변경(`npm run typecheck`로 `main.ts` 무수정 통과 확인). 지난 API 응답 값·표·testid 무변경. 샘플 데이터 무변경. 지운 파일 없음.

## 주요 결정과 계획·설계와 다른 점

- **응답 모양은 계약(C21·C22)을 따랐다**: 계획 Step 6의 줄임 표기(`DailyCostPoint { date, usd, unknownCount }`, `TrendWeek { start, end, partial, values }`)와 달리 계약의 필수 필드 `knownCount`, `weekStart`·`partial`·`metrics`를 썼다. `previousPeriod`는 REPORT_MIN_DATE 앞이면 `null`(BR96.1), C23에 `max`를 더했다(계획대로).
- **ValueMetrics 문 타입**: 계획의 `decisions: DecisionsDoor & HeroDecisionsDoor`는 함수 교차 타입이라 `view()`가 첫 겹 타입으로만 풀린다. 그래서 두 모양을 합친 `ChartDecisionsDoor`(timeline + scopeRuns·scopeEvents)를 두고, trend·activity 문은 선택 항목 `charts`(decisions·cost·directory·reportPeriod)와 `auditSlot`으로 넣었다. 지난 U12 시험 대역(hero 문만)은 고치지 않고 그대로 통과한다. `U8Options.decisions`는 `ChartDecisionsDoor`, `cost`는 `ChartCostDoor & HeroCostDoor`(main.ts 무수정).
- `CostLedger.daily`는 위치 인자 대신 summary와 같은 객체 쿼리 `{ level, key, from, to }`를 받는다. `dailyCents(view, scope, { from, to, today, dates })`.
- 캐시는 trend·activity 각각 최근 8개(따로 둔 Map 둘), 풀린 `to`가 오늘(서버 시간대) 앞일 때만, 새 스냅샷이면 비움, 지금 스냅샷일 때만 넣음.
- **진입 묶음 3KB 초과 → 문구 옮김(BR98.1, 계획대로)**: 문구를 등록 묶음에 두었을 때 +4,201B. 차트 문구를 지연 묶음의 `charts/messages.ts`·`chart-messages.ts`로 옮기고, 각 지연 묶음 뿌리(`ChartMessages`)가 셸 목록에 합친다(한국어가 영어 빈 키를 채움 — buildCatalog 규칙). 진입에 남은 새 문구는 U5 `u5.charts.loading/failed/retry` 셋뿐(U8 껍데기는 지난 `u8.loading`·`u8.error`·`u8.retry`).
- `cost-charts` 그룹 test에 설계 목록 외 `mixed-line-bar-chart/`를 더했다(LineChart가 그 폴더에서 다시 내보냄). `report-charts` 그룹에 `chart-request.ts`·`chart-messages.ts`를 더했고, 껍데기와 이름이 겹치지 않게 파일명을 `ReportChartsSlot.tsx`로 했다(끝 일치 검사).
- **차트 조각 검사는 `checkChartChunks`로 따로 두고 `main()`이 함께 돈다**: `checkChunks`에 넣으면 지난 U8·U10 묶음 시험의 가짜 manifest가 모두 실패하므로(기대값을 바꿔야 함) 분리했다. `REPORT_CHARTS_LIMIT_BYTES` = 첫 측정 7,270B × 1.5 = 10,905B(상한 50KB 안).
- **도넛**: 조각 둘레 제목·설명은 숨김(`hideTitles`·`hideDescriptions`) — 범례가 이름을 모두 보이고 열 조각이 겹치지 않게. 이로써 jsdom의 ResponsiveText 타이머 오류도 사라졌다.
- **히트맵 칸 이름(axe label-content-name-mismatch serious)**: `aria-label="화요일 10시 34건"`은 보이는 "34"가 이름 안의 낱말이 아니라 걸렸다. aria-label 대신 칸 내용이 이름이 되게 숨긴 앞뒤 글자 + 보이는 수로 바꿨다(`heatCellParts`). 이름 글자는 "화요일 10시 34건" 그대로.
- **히트맵 글자 대비**: 몸말 색(#c6c6cd)은 다크 40% 진하기 위에서 4.33:1이라 4.5 미달. 진하기 상한 40%는 그대로 두고, 칸 수를 Cloudscape Box h5 변형(제목 글자 색, 라이트 #0f141a·다크 #ebebf0)으로 그려 라이트 9.95:1·다크 6.19:1(대비 시험이 설치된 테마에서 값을 읽어 확인).
- **지난 화면 한 곳의 의미 없는 마크업 고침**: 보고 요약 빈 상태 `u8-empty`가 h1 다음 h3라 이번 끝-끝 axe(빈 상태)에서 heading-order(moderate)에 걸렸다. 모양은 그대로(`variant="h3"`), 태그만 h2(`tagOverride="h2"`). 문구·testid 그대로.
- 스파크라인은 U10 `Sparkline`을 `aria-hidden`으로 감싸고 바깥 `role="img"`에 주 이름(“10월 26일 주 (기간 끝에서 잘린 주)”)과 값 여덟을 적었다 — U10의 "n주 전" 이름은 지난 기간에 맞지 않기 때문.
- 차트 요청 실패는 셸 알림 없이 그 자리만(각 묶음의 `useChartRequest`, 콘솔에는 오류 이름만).
- 계획에 없던 시험 더함: `chart-messages.test.ts`(지연 문구 ko·en 키·변수 같음), `check-bundle-charts.test.ts`, 보고 차트 지연 실패 시험.

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u13-cost-report-charts` | 20 파일, 114개 통과(리뷰 반영 뒤; 처음 111개) |
| `npx vitest run tests/u13-cost-report-charts --coverage` | 시험 모두 통과. 범위 실행이라 `value-metrics/**`(U12 hero 파일 포함 61.5%)·time-rules·calc 등 기준으로 끝남 — 안내문대로 시험 실패 아님. 새 파일: daily·scope·trend·activity·donut-slices·trend-format·heat-model 100%, `calc/inputs.ts` 97.9% |
| `npx vitest run tests/u5-cost tests/u8-reports-analytics tests/u12-dashboard-hero tests/u10-visual-kit/server/vitest-config.test.ts` | 52 파일, 281개 통과(지난 U5·U8·U12 시험 그대로) |
| 끝-끝 `npm run test:e2e` | 85개 통과(U13 6개, U11 둘로 나뉜 axe 포함), axe 모든 등급 0건 라이트·다크, CSP 0건, 시연 장면 5 그대로 |
| 전체 `npm test` | 처음엔 237 파일 중 2개가 준비·정리 시간 초과로 실패(아래 "verify" 참고, 단언 실패 0). 고친 뒤 237 파일, 1,352개 통과 |
| 전체(U2 IO 시험 둘 뺀 커버리지 실행) | 236 파일 1,349개 통과, 전체 줄 커버리지 96.37%, 경로 기준 열일곱 모두 통과: `value-metrics/**` 100%, `ledger/**` 100%, `calc/**` 98.66%, `time-rules/**` 100%, donut-slices·trend-format·heat-model 100% |

시험 수(U13 단위, 리뷰 반영 뒤): contracts 5, daily 8, scope-helper 3, inputs 4, trend 11, activity 8, trend-cache 6, snapshot-retry 3, routes 8, lint-boundaries 3, charts-scale 5, check-bundle-charts 4, donut-slices 6, cost-chart-state 4, trend-format 9, heat-model 6, contrast 2, chart-messages 2, cost-charts 8, report-charts 9.

## `npm run verify`

- Step 1 변경만 있을 때: 종료 코드 0, **197초**.
- U13 전체 뒤: 두 번 돌려 둘 다 `npm test` 단계에서 실패(약 70초에 멈춤). 실패는 `tests/u2-ingestion/server/perf.test.ts:82`·`memory/memory.test.ts:28`의 `afterAll(() => removeDir(tmp))` 기본 10초 훅 시간 초과(2만 개 파일 임시 폴더 지우기)와, 한 번은 `tests/u9-traceability/server/trace-scale.test.ts` 준비 실패다. 시험 단언 실패는 없다. 따로 돌리면 둘 다 통과하고, **U13 시험을 모두 뺀 전체 실행에서도 같은 U2 훅이 시간 초과**했다. 이 컴퓨터에서 보안 에이전트(파일 감시)가 CPU 40% 안팎을 쓰고 부하 평균 5~9였다. 나머지 단계(lint, typecheck, demo:audit:check, test:e2e, check:bundle)는 따로 모두 통과(137초). 한도·훅 시간은 바꾸지 않았다 — 지휘자 판단 필요.
- 요청자 결정(정리 단계 60초)으로 시험 준비·정리의 시간만 고쳤다. 확인 내용·성능 한도·단언 수는 그대로다.
  - `tests/u2-ingestion/server/perf.test.ts`·`memory/memory.test.ts`: `afterAll`에 60초 한도.
  - `tests/u9-traceability/fixtures/trace-world.ts`(+ `u9-setup.ts` `readWorkspace`의 선택 인자 `timeoutMs`): 준비 단계에서 2,000개 인텐트를 디스크에서 읽을 때 출처 읽기 한도 120초. 부하가 크면 10초 출처 한도를 넘어 스냅샷이 비고 `keyOf`가 `TypeError`로 끝났다. 읽은 인텐트 수가 2,000이 아니면 이유를 적은 오류로 멈추게 했다. 재는 단계는 바뀌지 않았다.
- 고친 뒤 `npm run verify`: **종료 코드 0, 213초**(237 파일, 1,352개 통과, 끝-끝·묶음 검사 포함). CI 한도 30분의 절반(15분)보다 훨씬 짧다.

## 성능 (로컬, `CI` 아님)

규모 시험 데이터: 인텐트 2,000, 감사 항목 85,792, 단계 비용 29,790, 실행 52,196(**인텐트당 26.1**), 사건 27,841.

| 항목 | 중앙값 | 한도 |
|---|---|---|
| trend 지난 기간 캐시 없음 | 492~539ms | 1,500ms |
| trend 캐시 있음 | 0.3~0.4ms | 100ms |
| trend 오늘까지(매번 계산) | 476~480ms | 1,500ms |
| activity 캐시 없음 | 3.3~3.5ms | 500ms |
| activity 캐시 있음 | 0.2~0.3ms | 50ms |
| daily 366일 | 21.7~21.9ms | 200ms |

trend 캐시 없음이 1.2초 아래라 `summarizeWeeks` 전환은 하지 않았다.

화면(끝-끝): 비용·보고 화면 열고 차트까지 1초 안(시험 457ms·466ms 전체), 기간 바꿈 1초 안. 응답 도착부터 그리기(NFR1.45, 3회): 히트맵 168칸 8.9·2.9·8.4ms(중앙값 8.4ms), 선 11.6·9.5·10.7ms(중앙값 10.7ms) — 한도 100ms. 측정 방법: 페이지 안 `fetch`가 풀린 시각부터 MutationObserver가 끝 상태를 본 시각까지(둘 다 페이지의 `performance.now()`; Playwright `waitForResponse` 시각은 시계가 달라 쓰지 않음). LineChart는 점마다 DOM 요소가 없는 경로 하나라 "선 경로의 d 속성이 생김"을 끝으로 쟀다.

## 진입 묶음·차트 조각 (NFR10.41, NFR10.42)

| 항목 | 바이트(gzip) |
|---|---|
| U13 전(Step 2, 지금 `main`) | 700,015 |
| 문구를 등록 묶음에 둔 첫 측정 | 704,216(+4,201, 3KB 초과) |
| 최종 | 703,023 |
| U13 증가분 | **+3,008**(상한 3KB = 3,072 안) |
| `ENTRY_GZIP_LIMIT`(709,610)까지 여유 | 6,587(U14 몫) |
| `cost-charts` 경로(CostCharts + cost-charts JS·CSS 넷) | 50,913 / 한도 153,600 |
| `report-charts` 경로(ReportCharts JS·CSS + report-charts) | 7,354 / 한도 10,905(첫 측정 7,270 × 1.5) |

`cost-charts`가 150KB 안이라 `cost-donut`·`cost-line` 분리는 하지 않았다.

## U11 끝-끝 시간 초과 고침 (Step 1)

`detail-tabs.spec.ts:229` axe 시험은 라이트·다크를 한 시험에서 돌았고 로컬 **10.5초**(CI Node 22에서 30초 기본 한도를 한 번 넘음). 테마별 시험 둘로 나눴다(라이트 5.6초, 다크 5.5초). 상태 목록·axe·CSP 확인은 같고, 다크 쪽도 작은 작업 공간을 자기 시험에서 만든다(시험마다 출처를 지우므로). 단언 수 2 → 2 × 2. 이 파일 하나만 바뀌었고, 그 상태에서 `npm run verify` 통과(197초). 커밋 메시지 제안: "U11 e2e: split the light/dark axe walk into one test per theme (10.5 s locally, hit the 30 s timeout once on CI Node 22)".

## 기존 시험 기대값 변경과 이유 (team.md 규칙 — 단언 수 줄이지 않음)

| 시험 | 바뀐 것과 이유 | 단언 수 |
|---|---|---|
| `tests/u10-visual-kit/server/vitest-config.test.ts` "applies all fourteen targets" | 제목 seventeen, `toHaveLength(14)` → 17(U13 경로 기준 셋, NFR9.42). 새 시험 1개(u13 범위 기준·include) | 3 → 3, + 6 |
| `tests/e2e/u11-intent-detail/detail-tabs.spec.ts` axe 시험 | 한 시험 → 테마별 둘(시간 초과 고침) | 2 → 2 × 2 |

시험 대역 도우미 `tests/u5-cost/web/helpers.ts`(`/cost/daily` 응답, `dailyGets`·`dailyFail`)·`tests/u8-reports-analytics/web/helpers.ts`(`/reports/trend`·`/reports/activity` 응답, `chartCalls`·`chartFail`)는 새 경로 응답만 더했다 — 지난 `gets`·`calls` 순서 기대값은 그대로. 그 밖의 기존 시험·끝-끝은 바꾸지 않고 통과했다.

## 리뷰 반영 (코드 리뷰 READY, Minor 셋)

1. **시험 더함(구현 변경 없이 통과)**: `trend.test.ts`에 `America/New_York` 서머타임이 끝나는 주(2026-10-26 주 — 169시간, 그 주를 지나는 실행의 경과 41시간, current·마지막 주 값 = 같은 기간 /reports/summary)와 `Asia/Kolkata`(주 시작 2026-10-25 18:30Z, 경과 30.5시간, current = summary) 두 시험. `trend-cache.test.ts`에 "UTC 날짜와 서버 시간대 날짜가 다른 now" 시험 하나 — 서울(now 2026-11-04 23:30Z = 서울 11-05): 11-04로 끝나는 기간은 캐시, 11-05는 매번 계산; 로스앤젤레스(now 2026-11-05 03:00Z = LA 11-04): 11-04는 매번 계산, 11-03은 캐시. trend·activity 둘 다 확인.
2. **히트맵 live 줄**: [사람 활동만]을 끈 뒤 불러오기가 끝나면 live 줄이 "전체 활동 — 합계 n건"(en "All activity — n in total", 지연 문구 `chart-messages.ts`의 `u8.heat.allTotal`)을 알린다(처음 그릴 때는 조용함). 실패 글자는 한 곳만: 보이는 `u8-heatmap-failed` 상자가 늘 있는 live 줄의 내용이 되고, [다시 시도]는 live 줄 밖에 둔다. 시험: `report-charts.test.tsx` live 줄 시험에 "실패 글자가 한 번만·live 줄 안", "다시 시도 뒤 전체 활동 합계 35건" 단언을 더함(단언 수 늘어남), 끝-끝 키보드 시험에 토글을 다시 끈 뒤 전체 활동 합계, 끝-끝 axe 상태 목록에 "히트맵 실패"(시험 응답 500)를 더함 — 라이트·다크 axe 0건.
3. **쌍둥이 파일 주석**: `src/web/u5-cost/charts/use-chart-request.ts` ↔ `src/web/u8-reports-analytics/chart-request.ts`, `src/web/u5-cost/LazyCostCharts.tsx` ↔ `src/web/u8-reports-analytics/ReportChartsSlot.tsx` 머리 주석에 짝 파일 경로와 "같게 유지(U5·U8 화면 경계가 한 파일 공유를 막음)"를 적었다.

확인: `npx vitest run tests/u13-cost-report-charts` 20 파일 114개 통과, `npx playwright test tests/e2e/u13-cost-report-charts` 6개 통과(NFR1.45 히트맵 중앙값 9.2ms, 선 11.8ms), `npm run lint`·`npm run typecheck` 통과. 묶음: 진입 703,016B(+3,001), `cost-charts` 50,914B, `report-charts` 7,397B(한도 10,905). 새 파일 없음(manifest 그대로).

## 추적

`traceability.json`: 업스트림 49개(AC 9, NFR 상세 30, BR 10) 모두 OK. reverse 1개(U11 끝-끝 고침, N/A).

## 작업 중 지킨 것과 어긴 것

- 셸로 파일을 쓰지 않는다는 규칙을 두 번 어겼다: Step 1 verify의 stderr를 프로젝트 루트 `verify-step1.err`로 보냈다가 지웠고, `value-metrics/index.ts`에 `sed -i`를 한 번 돌렸다(맞는 줄이 없어 내용 변화 없음, 그 뒤 파일 도구로 고침).
