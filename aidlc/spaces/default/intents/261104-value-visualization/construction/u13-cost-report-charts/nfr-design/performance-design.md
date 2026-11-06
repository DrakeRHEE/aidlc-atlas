# 성능 설계 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/nfr-requirements/{performance-requirements.md, scalability-requirements.md, observability-requirements.md}`(NFR1.41~NFR1.47, NFR10.41·10.42), `construction/u13-cost-report-charts/functional-design/rules.md`(BR95~BR98), `inception/contract-design/contract-summary.md`(C20~C23, C28), 지금 코드 `src/server/u8-reports-analytics/{index.ts(ANALYTICS_CACHE_SIZE 8, this.audit 인스턴스 slot, summary 한 번 읽기), routes.ts(run, QUERY_NAMES), calc/summary.ts(summarizePeriod), value-metrics/index.ts(ValueMetricsOptions: HeroDecisionsDoor·HeroCostDoor)}`, `src/server/u5-cost/{index.ts, ledger/{weekly.ts, summary.ts(inScope·scopeExists 비공개)}, routes.ts(removeAdditional, no-store 없음)}`, `src/shared/time-rules/{totals.ts(periodIntentTotal — 열린 실행은 now까지), calendar.ts(wallClockCell)}`, `vite.config.ts`(markdown·report-export 그룹 `includeDependenciesRecursively: false`, `$initial` priority -1), `scripts/check-bundle.mjs`, `tests/u5-cost/fixtures/synth-cost.ts`(synthWorld: timeAt 2026-01-01부터 300일, costPerIntent·plainPerIntent 옵션), 첫 리뷰(NOT-READY: Major 5·Minor 7 — 모두 반영, 다시 검토 READY, 리뷰어 측정: real-scale `/reports/summary` 첫 134ms·두 번째 18ms, 6만 건 wallClockCell 서울 105ms·콜카타 91ms).

## 1. 날짜별 비용 (NFR1.43)

```
CostLedger.daily(level, key, from?, to?):          # index.ts — today = dateInZone(now(), timeZone) here (ledger/** has no clock)
  view = await view()
  if !scopeExists(view, level, key) -> null (404)
  dailyCents(view, { level, key }, from, to, today): # ledger/daily.ts, pure
    forEachStageCostInScope(view, scope, (cost, intent) => ...)   # callback, no array
    lo = from ?? earliest localDate seen; hi = to ?? today
    both given & days > 366 -> input error; derived & days > 366 -> lo = hi - 365, clipped
    dense lo..hi from a Map<date, {cents, known, unknown}>
```

- `summary.ts`에서 `inScope`·`scopeExists`를 내보내고, 새 `ledger/scope.ts`의 `forEachStageCostInScope(view, scope, fn)`(콜백 — 배열을 만들지 않음, hero 캐시 경로에 할당 없음)를 daily와 weekly가 함께 쓴다. weekly는 범위 없는 `forEachStageCostInScope(view, null, fn)`로 바꾸되 `hasCostEver`·한 구간일 때의 `earliest` 사전 걸러내기는 그대로 둔다 — 완료 기준: 지난 U12 weekly 시험 전부 그대로 통과.
- 한 번 훑기, 캐시 없음. 200ms 목표는 단계 비용 약 3만 건(6절 데이터)에서.

## 2. 보고 증감·주간 추이 (NFR1.41)

- `calc/inputs.ts`: 지난 `intentsOf`·`auditTimesOf` 몸통을 그대로 옮겨 내보냄. `slot` 인자는 `inputs.ts`에 둔 최소 구조 타입 `TimelineSource = { readonly snapshotId: string; timeline(key: string): TimelineRead | null }`(index.ts의 DecisionsDoor가 이것을 따름 — calc → index.ts 타입 순환 없음). 시계 없음(Date.parse만) — `calc/**` 시계 금지 블록과 맞음.
- **감사 시각 slot**: 모듈 상태로 두지 않는다. `calc/inputs.ts`의 `class AuditTimeSlot { #byId = new WeakMap<Snapshot, Map<string, Float64Array>>(); get(snapshot) }`를 `createU8()`이 하나 만들어 ReportsAnalytics와 ValueMetrics에 주입한다(키가 Snapshot 객체 — 같은 snapshotId 다른 내용이 섞이지 않음). 지난 `this.audit` 필드는 이것으로 바뀐다.
- trend 한 번(BR96.1): 한 스냅샷 읽기 안에서 U5 `summary({ level: 'org', from, to })`를 지금·직전·8주 열 번, `directory.listProjects()` 한 번, 비교 뒤 await 없이 `summarizePeriod` 열 번.
- **어림(측정 근거)**: 지난 real-scale(synthWorld 2,000개, 진짜 U3·U4·U5)에서 `/reports/summary` 같은 스냅샷 두 번째 요청 18ms(U5 summary + listProjects + summarizePeriod 한 번). 열 번이면 약 0.2초, 6절 데이터(인텐트당 실행 수는 가정 — 첫 측정 뒤 기록)로 약 2~3배 → 0.4~0.6초. 요구 1.5초 안.
- **전환 기준**: 첫 측정이 1.2초(1.5초의 80%) 이상이면 8주 값을 주마다 summarize하지 않고 한 번 훑어 주 칸에 나눠 담는 `summarizeWeeks`로 바꾼다(지금·직전 두 기간은 summarizePeriod 그대로).
- **캐시와 now**: 열린 실행의 경과는 now까지 늘고(periodIntentTotal) 마지막 주 끝도 now에 달린다. 그래서 period.to가 오늘(서버 시간대)보다 앞일 때만 캐시한다(그때는 모든 기간 끝이 지난 시각이라 now와 상관없음). period.to가 오늘 이상이면 매번 계산한다(summary도 캐시 없음 — current = summary totals 유지). 키 `trend|snapshotId|from|to`(기본 기간을 풀어 확정한 from·to — 요청 값이 비어 있어도 풀린 값으로), 최근 8개, 스냅샷이 바뀌면 비움. 시험 문 `clearCache()`.

## 3. 활동 히트맵 (NFR1.42)

- humanOnly false: AuditTimeSlot의 인텐트별 오름차순 Float64Array에서 기간 [startMs, endMs)를 이진 탐색으로 자르고(절대 시각이라 서머타임에서도 정확), 그 시각마다 `wallClockCell`을 그대로 부른다 — 캐시 없음(리뷰 측정 6만 건 약 100ms, 30분·45분 시간대에서도 정확).
- humanOnly true: U4 사건(scopeEvents)에서 isHumanDecision만, occurredAt이 기간 안이면 칸.
- 캐시: period.to(풀린 값)가 오늘 앞일 때만, 키 `activity|snapshotId|from|to|humanOnly`(풀린 from·to), 최근 8개.

## 4. ValueMetrics 문과 경로

- `ValueMetricsOptions`를 넓힌다: `decisions: DecisionsDoor & HeroDecisionsDoor`(timeline·scopeRuns·scopeEvents), `cost: CostDoor & HeroCostDoor`(summary·weekly), `directory: DirectoryDoor`(listProjects), `reportPeriod`(기본 기간), `auditSlot: AuditTimeSlot`. `register.ts`의 `createU8`이 같은 인스턴스들을 넘긴다(main.ts 무변경 — U12와 같은 교차 타입).
- `routes.ts`: `run()`의 `kind` 타입에 `'trend' | 'activity'`를 더하고, 허용 쿼리 이름 집합을 인자로 받는다(`names`, 기본 `QUERY_NAMES` — hero와 같은 방식). activity는 `{from, to, timeZone, humanOnly}`. 시험: `humanOnly=true` 200, `humanOnly=x` 400.
- trend·activity의 재시도 오류는 지난 `ReportRetryError`를 쓴다(409, report-retry-exhausted).

## 5. 화면 (NFR1.44, NFR1.45)

- 비용 화면: summary 응답으로 도넛 바로, daily는 summary와 동시에.
- 보고 화면: summary·trend 동시, 히트맵은 지연 묶음 불러온 뒤 요청.
- 히트맵은 HTML 칸 168개.

## 6. 묶음 (NFR10.41, NFR10.42)

- `vite.config.ts` `codeSplitting.groups`에 두 그룹을 `$initial`(priority -1)보다 **낮은 priority -2**로 더한다 — `$initial`이 먼저 진입 모듈을 진입에 남기고, 남은 차트 모듈만 이 그룹이 가져간다. 두 그룹 모두 `includeDependenciesRecursively: false`(지난 두 그룹과 같음 — React 등이 따라 들어오지 않음).
  - `cost-charts` test: 경로에 `/src/web/u5-cost/charts/`가 있거나, `packageOf(id) === '@cloudscape-design/components'`이고 그 안 경로가 `pie-chart/`·`line-chart/`·`internal/components/{cartesian-chart, chart-filter, chart-legend, chart-plot, chart-popover, chart-series-details, chart-series-marker, chart-status-container, chart-wrapper}/` 중 하나이거나, `packageOf(id)`가 `d3-shape`·`d3-path`.
  - `report-charts` test: `/src/web/u8-reports-analytics/{ReportCharts.tsx, TrendLine.tsx, trend-format.ts, heatmap/}`.
- 화면은 `React.lazy(() => import('./charts/CostCharts.tsx'))`·`import('./ReportCharts.tsx')` 껍데기만 진입에.
- `check-bundle.mjs` 새 검사: 코드 생성이 빌드 뒤 manifest에서 두 조각의 키(그룹 이름 `cost-charts`·`report-charts`가 붙은 항목)를 확인해 정한다. (가) 각 이름의 조각이 정확히 하나, (나) 진입(`index.html`)에서 정적 import로 닿지 않음(dynamicImports로만), (다) 전체 경로(그 조각 + 그 조각이 정적으로 끌고 오는 진입 밖 조각들)의 JS와 CSS gzip 합이 `COST_CHARTS_LIMIT_BYTES = 150KB`, `REPORT_CHARTS_LIMIT_BYTES`(첫 측정 × 1.5, 상한 50KB) 이하. `cost-charts`가 150KB를 넘으면 `cost-donut`·`cost-line` 둘로 나눈다.
- 진입 증가 3KB: check-bundle이 따로 잡지 않는다(한도는 전체 `ENTRY_GZIP_LIMIT` 하나). 코드 생성 첫 단계에서 U13 전 진입 바이트(지금 700,015)를 기록하고 마지막에 다시 재서 코드 요약에 적는다. 3KB를 넘으면 새 문구를 지연 묶음 쪽 문구 등록으로 옮긴다.

## 7. 성능 시험

| 시험 | 데이터·조건 | 판정(로컬, `CI=true` 두 배) |
|---|---|---|
| `tests/u13-cost-report-charts/server/charts-scale.test.ts` | `u8App`(진짜 U3·U4·U5) + U13 도우미 `charts-world.ts`: `synthWorld({ plainPerIntent: 28, costPerIntent: 15 })`(기본 크기 인텐트 2,000개 — projects × spacesPerProject × intentsPerSpace, 감사 항목 인텐트당 43, 단계 비용 약 3만 건). 시각은 synthWorld의 2026-01-01부터 300일 그대로 두고 now를 그 범위 끝 근처로 고정한다(스냅샷이 동결돼 후처리 불가 — daily 366일은 300일 데이터 + 앞쪽 빈 날로 채워짐). 인텐트당 실행 수는 첫 측정 뒤 코드 요약에 기록. beforeAll 180초, 시험마다 60초 | trend(period.to 어제까지, 캐시 대상) 캐시 없음 ≤ 1,500ms·있음 ≤ 100ms, period.to 오늘 trend ≤ 1,500ms(매번 계산), activity 캐시 없음 ≤ 500ms·있음 ≤ 50ms, daily 366일 ≤ 200ms — 예열 1 + 5 중앙값, 캐시 없음은 매번 `clearCache()` |
| `tests/u13-cost-report-charts/server/trend-cache.test.ts` | 대역 문 + 열린 실행 인텐트 | to = 어제 → 두 번째 요청 캐시, to = 오늘 → 매번 계산, now를 앞으로 옮기면 to = 오늘 trend의 current = 같은 기간 /reports/summary totals(열린 실행 경과 늘어남), 기본 기간(쿼리 없음)은 풀린 from·to로 키 |
| `tests/e2e/u13-cost-report-charts/charts.spec.ts` | 샘플 모드 | 화면 열고 차트까지 1초, 기간 바꿈 뒤 1초, 응답 도착(`waitForResponse`)부터 히트맵 168칸·선 점이 다 생길 때까지 100ms(3회 중앙값) |
