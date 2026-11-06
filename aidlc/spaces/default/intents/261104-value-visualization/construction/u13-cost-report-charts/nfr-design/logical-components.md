# 논리 구성 요소 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/nfr-design/{performance-design.md, security-design.md, scalability-design.md, reliability-design.md, observability-design.md}`, `construction/u13-cost-report-charts/nfr-requirements/tech-stack-decisions.md`(NFR3.41·3.42, NFR8.42, NFR9.41·9.42, NFR10.43, NFR11.42), `construction/u13-cost-report-charts/functional-design/frontend-components.md` 6·7절, `vitest.config.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`.

## 1. 조각과 실패 범위

| 조각 | 위치 | 실패가 미치는 범위 | 장치 |
|---|---|---|---|
| 날짜별 비용 | `src/server/u5-cost/ledger/{daily.ts(새), scope.ts(새 — forEachStageCostInScope 콜백, weekly와 공유), summary.ts(inScope·scopeExists 내보냄)}`, `index.ts`(daily, today를 여기서 넘김), `routes.ts`(`/cost/daily`, no-store) | 비용 선 | 계산·경로 시험, `ledger/**` 95% |
| 보고 계산 입력 | `src/server/u8-reports-analytics/calc/inputs.ts`(intentsOf·auditTimesOf 옮김, TimelineSource 구조 타입, AuditTimeSlot 클래스), `index.ts`(가져다 씀), `register.ts`(AuditTimeSlot 하나 만들어 둘에 주입) | 보고 전체(지난 summary·analytics 포함) | 지난 U8 시험 전부, `calc/**` 95% |
| 증감·히트맵 | `src/server/u8-reports-analytics/value-metrics/{trend.ts, activity.ts}`(새), `index.ts`(ValueMetricsOptions 넓힘 — decisions·cost 교차 타입, directory, reportPeriod, auditSlot; trend·activity·캐시·clearCache·scope().auditTimes), `routes.ts`(두 경로, run의 kind·names 인자) | 보고 증감·히트맵 | 계산·캐시·경로·규모 시험, `value-metrics/**` 95% |
| 공유 타입 | `src/shared/contracts/`(C21~C23, REQUIRED_FIELDS) | 서버·화면 | 계약 시험 |
| 비용 차트 | `src/web/u5-cost/charts/{CostCharts.tsx, CostShareDonut.tsx, DailyCostLine.tsx, donut-slices.ts, cost-chart-state.ts}`(지연), `CostPage.tsx`(lazy 껍데기), `api.ts`, `messages.ts` | 비용 차트 자리 | 화면·순수 시험, donut-slices 95% |
| 보고 차트 | `src/web/u8-reports-analytics/{ReportCharts.tsx, TrendLine.tsx, trend-format.ts, heatmap/{ActivityHeatmap.tsx, heat-model.ts}}`(지연), `SummaryTab.tsx`(lazy 껍데기), `api.ts`, `messages.ts` | 보고 증감·히트맵 자리 | 화면·순수 시험, trend-format·heat-model 95% |
| 묶음 | `vite.config.ts`(cost-charts·report-charts 그룹), `scripts/check-bundle.mjs`(두 조각 검사·한도 상수) | 빌드 | check:bundle, check-bundle 시험 |
| 시험 설정 | `vitest.config.ts` | 커버리지 판정 | 설정 시험 — **코드 생성 첫 단계** |

## 2. 시험 설정 (NFR9.41, NFR9.42)

- server 프로젝트 include에 `tests/u13-cost-report-charts/server/**/*.test.ts`와 `tests/u13-cost-report-charts/web/**/*.test.ts`, web 프로젝트 include에 `tests/u13-cost-report-charts/web/**/*.test.tsx`.
- `PATH_TARGETS`: `value-metrics/**` 소유자에 `u13-cost-report-charts` 더함, 새 세 줄 95%·소유자 [u13-cost-report-charts] — `src/web/u5-cost/charts/donut-slices.ts`, `src/web/u8-reports-analytics/trend-format.ts`, `src/web/u8-reports-analytics/heatmap/heat-model.ts`.
- 바뀌는 기존 단언: `tests/u10-visual-kit/server/vitest-config.test.ts` 전체 기준 수 14 → 17(이유: U13 세 줄), u13 범위 확인 줄 더함.
- 단위 범위 실행은 새 파일 줄 커버리지 기록용, U13이 바꾸지 않는 `calc/**`·`ledger/**`·`time-rules/**` 기준은 전체 `npm run verify`로 판정.
- 끝-끝 새 spec `tests/e2e/u13-cost-report-charts/charts.spec.ts`.

## 3. 공유 자원

| 자원 | 같이 쓰는 단위 | 규칙 |
|---|---|---|
| U5 `index.ts`·`ledger/` | U12(weekly) | 더하기만, weekly는 공용 scope 도우미로 바꿔도 결과 같음(U12 시험) |
| U8 `index.ts`·`calc/` | 지난 U8 | 몸통 그대로 옮김, 지난 U8 시험 전부 |
| `value-metrics/` | U12(hero) | hero 뜻·필드 그대로(C28), scope()에 auditTimes만 더함 |
| `vite.config.ts`·`check-bundle.mjs` | 모든 화면 | 그룹·검사 더하기만, 지난 한도 그대로 |
| 진입 묶음 여유 | U14 | U13 상한 3KB, 나머지 U14 |
| 새 실행 의존 | — | 0개 |

## 4. 접근성·언어 (NFR3.41, NFR3.42, NFR8.42)

- 도넛: ariaLabel·ariaDescription·i18nStrings(ko·en), 범례 이름·금액·비중 글자, 같은 값의 지난 표 아래 그대로.
- 선: ariaLabel·i18nStrings, [표로 보기].
- 증감: ▲▼ + 글자, 스파크라인 aria-label 여덟 값.
- 히트맵: role grid, roving tabindex(heat-model `nextHeatCell`), 칸 이름, 포커스 기억, aria-live, 진하기 상한 40%(라이트·다크 대비 시험).
- 끝-끝 axe(모든 등급, 라이트·다크): 비용 화면(도넛·선·세 빈 상태 — 시험 데이터로 만듦), 보고 화면(증감·히트맵·토글·빈 상태·불러오는 중).
